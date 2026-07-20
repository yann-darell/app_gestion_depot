import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { startDate, endDate, items } = body; // items: array of { productId, stockInitial, stockPhysique }

    if (!startDate || !endDate || !items || !items.length) {
      return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Run calculations inside a transaction to save the audit
    const result = await prisma.$transaction(async (tx) => {
      // 1. Create the parent InventoryAudit record
      const audit = await tx.inventoryAudit.create({
        data: {
          startDate: start,
          endDate: end,
        },
      });

      const auditItems = [];

      for (const item of items) {
        // Fetch deliveries (Entrées) for this product in the period
        const deliverySum = await tx.deliveryItem.aggregate({
          where: {
            productId: item.productId,
            delivery: {
              date: {
                gte: start,
                lte: end,
              },
            },
          },
          _sum: {
            quantityCrates: true,
          },
        });

        // Fetch transfers out (from gros to detail) for this product in the period
        const transferSum = await tx.stockTransfer.aggregate({
          where: {
            productId: item.productId,
            date: {
              gte: start,
              lte: end,
            },
          },
          _sum: {
            quantityCrates: true,
          },
        });

        const initial = Number(item.stockInitial) || 0;
        const deliveriesVal = deliverySum._sum.quantityCrates || 0;
        const transfersVal = transferSum._sum.quantityCrates || 0;
        const physical = Number(item.stockPhysique) || 0;

        // Vendu Théorique = Stock Initial + Entrées - Transferts au détail - Stock Physique Restant
        const vendu = Math.max(0, initial + deliveriesVal - transfersVal - physical);

        const auditItem = await tx.inventoryAuditItem.create({
          data: {
            auditId: audit.id,
            productId: item.productId,
            stockInitial: initial,
            entrees: deliveriesVal,
            transfersOut: transfersVal,
            stockPhysique: physical,
            venduTheorique: vendu,
          },
        });

        auditItems.push(auditItem);
      }

      return { audit, items: auditItems };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error creating audit:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET: Retrieve past audits
export async function GET() {
  try {
    const audits = await prisma.inventoryAudit.findMany({
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ audits });
  } catch (error: any) {
    console.error('Error fetching audits:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
