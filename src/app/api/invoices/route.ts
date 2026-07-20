import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// GET: Retrieve invoices for the active session
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    const invoices = await prisma.invoice.findMany({
      where: sessionId ? { sessionId } : undefined,
      include: {
        items: {
          include: { product: true },
        },
        payments: true,
      },
      orderBy: { date: 'desc' },
    });

    return NextResponse.json({ invoices });
  } catch (error: any) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Create a new wholesale invoice and adjust stock
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerName, totalAmount, paymentStatus, amountPaid, remainingBalance, sessionId, items } = body;

    if (!sessionId || !items || !items.length || totalAmount === undefined || paymentStatus === undefined) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    // Verify the session is open
    const session = await prisma.dailySession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.status !== 'OPEN') {
      return NextResponse.json({ error: 'La session de caisse doit être ouverte pour vendre' }, { status: 400 });
    }

    // Run in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create the invoice
      const invoice = await tx.invoice.create({
        data: {
          customerName: customerName || 'Client Gros anonyme',
          totalAmount: Number(totalAmount),
          paymentStatus,
          amountPaid: Number(amountPaid) || 0,
          remainingBalance: Number(remainingBalance) || 0,
          sessionId,
        },
      });

      // 2. Create the invoice items and decrement wholesale stock
      for (const item of items) {
        await tx.invoiceItem.create({
          data: {
            invoiceId: invoice.id,
            productId: item.productId,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
          },
        });

        // Decrement stockGros
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockGros: {
              decrement: Number(item.quantity),
            },
          },
        });
      }

      // 3. Log payment if there is an upfront payment
      let paymentRecord = null;
      if (Number(amountPaid) > 0) {
        paymentRecord = await tx.payment.create({
          data: {
            invoiceId: invoice.id,
            amount: Number(amountPaid),
            sessionId,
          },
        });
      }

      return { invoice, paymentRecord };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error creating invoice:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
