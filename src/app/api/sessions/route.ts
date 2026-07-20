import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// GET: Get the current active session or list of sessions
export async function GET() {
  try {
    const activeSession = await prisma.dailySession.findFirst({
      where: { status: 'OPEN' },
      include: {
        invoices: true,
        barTabs: true,
        transfers: true,
        payments: true,
      },
    });

    return NextResponse.json({ activeSession });
  } catch (error: any) {
    console.error('Error fetching session:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Open a new daily session
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { cashStart } = body;

    if (cashStart === undefined || isNaN(Number(cashStart))) {
      return NextResponse.json({ error: 'Montant de caisse de départ requis' }, { status: 400 });
    }

    // Check if there is already an open session
    const existingOpenSession = await prisma.dailySession.findFirst({
      where: { status: 'OPEN' },
    });

    if (existingOpenSession) {
      return NextResponse.json({ error: 'Une session est déjà ouverte' }, { status: 400 });
    }

    const session = await prisma.dailySession.create({
      data: {
        cashStart: Number(cashStart),
        status: 'OPEN',
      },
    });

    return NextResponse.json({ session });
  } catch (error: any) {
    console.error('Error opening session:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Close the active daily session
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { cashEnd } = body;

    if (cashEnd === undefined || isNaN(Number(cashEnd))) {
      return NextResponse.json({ error: 'Montant de caisse finale requis' }, { status: 400 });
    }

    const activeSession = await prisma.dailySession.findFirst({
      where: { status: 'OPEN' },
    });

    if (!activeSession) {
      return NextResponse.json({ error: 'Aucune session ouverte trouvée' }, { status: 400 });
    }

    const updatedSession = await prisma.dailySession.update({
      where: { id: activeSession.id },
      data: {
        cashEnd: Number(cashEnd),
        status: 'CLOSED',
        closedAt: new Date(),
      },
    });

    return NextResponse.json({ session: updatedSession });
  } catch (error: any) {
    console.error('Error closing session:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
