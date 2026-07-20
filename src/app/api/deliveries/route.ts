import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { invoiceNumber, totalAmount, sessionId, items } = body;

    if (!sessionId || !items || !items.length || totalAmount === undefined) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    // Verify session is open
    const session = await prisma.dailySession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.status !== 'OPEN') {
      return NextResponse.json({ error: 'La session de caisse doit être ouverte pour recevoir une livraison' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create Delivery
      const delivery = await tx.delivery.create({
        data: {
          invoiceNumber,
          totalAmount: Number(totalAmount),
          sessionId,
        },
      });

      // 2. Create items and increment stockGros
      for (const item of items) {
        await tx.deliveryItem.create({
          data: {
            deliveryId: delivery.id,
            productId: item.productId,
            quantityCrates: Number(item.quantityCrates),
            unitPriceCrate: Number(item.unitPriceCrate),
          },
        });

        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockGros: {
              increment: Number(item.quantityCrates),
            },
          },
        });
      }

      return delivery;
    });

    return NextResponse.json({ delivery: result });
  } catch (error: any) {
    console.error('Error posting delivery:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET: List all deliveries
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    const deliveries = await prisma.delivery.findMany({
      where: sessionId ? { sessionId } : undefined,
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json({ deliveries });
  } catch (error: any) {
    console.error('Error fetching deliveries:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
