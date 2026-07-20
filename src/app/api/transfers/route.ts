import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, quantityCrates, sessionId } = body;

    if (!productId || !quantityCrates || isNaN(Number(quantityCrates)) || !sessionId) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    const cratesNum = Number(quantityCrates);

    // Verify session is open
    const session = await prisma.dailySession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.status !== 'OPEN') {
      return NextResponse.json({ error: 'La session de caisse doit être ouverte pour transférer du stock' }, { status: 400 });
    }

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return NextResponse.json({ error: 'Produit introuvable' }, { status: 404 });
    }

    if (product.stockGros < cratesNum) {
      return NextResponse.json({ error: `Stock de gros insuffisant. Disponible : ${product.stockGros} casiers` }, { status: 400 });
    }

    const bottlesNum = Math.round(cratesNum * product.bottlesPerCrate);

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create StockTransfer log
      const transfer = await tx.stockTransfer.create({
        data: {
          productId,
          quantityCrates: cratesNum,
          quantityBottles: bottlesNum,
          sessionId,
        },
      });

      // 2. Decrement stockGros and increment stockDetail
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockGros: {
            decrement: cratesNum,
          },
          stockDetail: {
            increment: bottlesNum,
          },
        },
      });

      return { transfer, product: updatedProduct };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error transferring stock:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET: Retrieve stock transfers
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    const transfers = await prisma.stockTransfer.findMany({
      where: sessionId ? { sessionId } : undefined,
      include: {
        product: true,
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json({ transfers });
  } catch (error: any) {
    console.error('Error fetching transfers:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
