import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { amount, sessionId } = body;

    if (!amount || isNaN(Number(amount)) || !sessionId) {
      return NextResponse.json({ error: 'Montant et ID de session requis' }, { status: 400 });
    }

    const paymentAmount = Number(amount);

    // Verify session is open
    const session = await prisma.dailySession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.status !== 'OPEN') {
      return NextResponse.json({ error: 'La session de caisse doit être ouverte pour encaisser' }, { status: 400 });
    }

    // Verify invoice exists
    const invoice = await prisma.invoice.findUnique({
      where: { id },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Facture introuvable' }, { status: 404 });
    }

    if (invoice.remainingBalance <= 0) {
      return NextResponse.json({ error: 'Cette facture est déjà soldée' }, { status: 400 });
    }

    const newAmountPaid = invoice.amountPaid + paymentAmount;
    const newRemainingBalance = Math.max(0, invoice.remainingBalance - paymentAmount);
    const newPaymentStatus = newRemainingBalance === 0 ? 'PAID' : 'PARTIAL';

    const result = await prisma.$transaction(async (tx) => {
      // 1. Create payment record
      const payment = await tx.payment.create({
        data: {
          invoiceId: id,
          amount: paymentAmount,
          sessionId,
        },
      });

      // 2. Update invoice
      const updatedInvoice = await tx.invoice.update({
        where: { id },
        data: {
          amountPaid: newAmountPaid,
          remainingBalance: newRemainingBalance,
          paymentStatus: newPaymentStatus,
        },
      });

      return { payment, invoice: updatedInvoice };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error adding invoice payment:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
