import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// GET: Retrieve bar tabs
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');
    const status = searchParams.get('status'); // e.g. "OPEN" or "PAID"

    const whereClause: any = {};
    if (sessionId) whereClause.sessionId = sessionId;
    if (status) whereClause.status = status;

    const barTabs = await prisma.barTab.findMany({
      where: whereClause,
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ barTabs });
  } catch (error: any) {
    console.error('Error fetching bar tabs:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: Open a new bar tab or add items to an existing open tab
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id, tableName, sessionId, items } = body;

    if (!sessionId || !items || !items.length) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    // Verify session is open
    const session = await prisma.dailySession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.status !== 'OPEN') {
      return NextResponse.json({ error: 'La session de caisse doit être ouverte pour commander' }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      let tabId = id;
      let totalAdded = 0;

      // Calculate total for new items
      for (const item of items) {
        totalAdded += Number(item.quantity) * Number(item.unitPrice);
      }

      if (tabId) {
        // 1. Update existing tab
        const existingTab = await tx.barTab.findUnique({
          where: { id: tabId },
        });

        if (!existingTab || existingTab.status !== 'OPEN') {
          throw new Error('Table introuvable ou déjà payée');
        }

        await tx.barTab.update({
          where: { id: tabId },
          data: {
            totalAmount: {
              increment: totalAdded,
            },
          },
        });
      } else {
        // 2. Create new tab
        if (!tableName) {
          throw new Error('Nom de la table requis pour une nouvelle commande');
        }

        const newTab = await tx.barTab.create({
          data: {
            tableName,
            status: 'OPEN',
            totalAmount: totalAdded,
            sessionId,
          },
        });
        tabId = newTab.id;
      }

      // 3. Add items and update detail stocks
      for (const item of items) {
        // Check if item already exists in this tab
        const existingItem = await tx.barTabItem.findFirst({
          where: {
            barTabId: tabId,
            productId: item.productId,
          },
        });

        if (existingItem) {
          // Increment quantity
          await tx.barTabItem.update({
            where: { id: existingItem.id },
            data: {
              quantity: {
                increment: Number(item.quantity),
              },
            },
          });
        } else {
          // Create new tab item
          await tx.barTabItem.create({
            data: {
              barTabId: tabId,
              productId: item.productId,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
            },
          });
        }

        // Decrement detail stock
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockDetail: {
              decrement: Number(item.quantity),
            },
          },
        });
      }

      // Return the updated bar tab with items
      return await tx.barTab.findUnique({
        where: { id: tabId },
        include: {
          items: {
            include: { product: true },
          },
        },
      });
    });

    return NextResponse.json({ barTab: result });
  } catch (error: any) {
    console.error('Error posting to bar-tabs:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT: Close/pay a bar tab
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID de la table requis' }, { status: 400 });
    }

    const tab = await prisma.barTab.findUnique({
      where: { id },
    });

    if (!tab) {
      return NextResponse.json({ error: 'Table introuvable' }, { status: 404 });
    }

    if (tab.status === 'PAID') {
      return NextResponse.json({ error: 'Cette table est déjà réglée' }, { status: 400 });
    }

    const updatedTab = await prisma.barTab.update({
      where: { id },
      data: {
        status: 'PAID',
        closedAt: new Date(),
      },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    return NextResponse.json({ barTab: updatedTab });
  } catch (error: any) {
    console.error('Error closing bar tab:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
