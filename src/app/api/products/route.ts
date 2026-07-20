import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// GET: Retrieve all products
export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { name: 'asc' },
    });
    return NextResponse.json({ products });
  } catch (error: any) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Add a new product (optional, but good for completeness)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, category, priceGros, priceDetail, bottlesPerCrate, stockGros, stockDetail } = body;

    if (!name || !category || priceGros === undefined || priceDetail === undefined) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        name,
        category,
        priceGros: Number(priceGros),
        priceDetail: Number(priceDetail),
        bottlesPerCrate: bottlesPerCrate ? Number(bottlesPerCrate) : 12,
        stockGros: stockGros ? Number(stockGros) : 0,
        stockDetail: stockDetail ? Number(stockDetail) : 0,
      },
    });

    return NextResponse.json({ product });
  } catch (error: any) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
