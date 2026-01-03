import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function DELETE(request, context) {
    try {
        const { orderId } = await context.params;
        const userId = request.headers.get("x-user-id");

        if (!userId) {
            return NextResponse.json(
                { message: "未登入" },
                { status: 401 }
            );
        }

        // 檢查訂單是否存在且屬於該用戶
        const order = await prisma.order.findFirst({
            where: {
                id: orderId,
                customerId: userId,
                status: "COMPLETED"  // 只允許刪除已完成的訂單
            }
        });

        if (!order) {
            return NextResponse.json(
                { message: "找不到訂單或無權限刪除" },
                { status: 404 }
            );
        }

        // 刪除訂單項目
        await prisma.orderItem.deleteMany({
            where: { orderId }
        });

        // 刪除訂單
        await prisma.order.delete({
            where: { id: orderId }
        });

        return NextResponse.json(
            { message: "訂單已成功刪除" },
            { status: 200 }
        );
    } catch (error) {
        console.error("刪除訂單失敗:", error);
        return NextResponse.json(
            { message: "伺服器錯誤", error: String(error) },
            { status: 500 }
        );
    }
} 
export async function GET(request, context) {

  const { orderId } = await context.params;

  const userId = request.headers.get("x-user-id");   // ← 如果要驗證本人
 
  if (!orderId || typeof orderId !== "string") {

    return NextResponse.json({ message: "orderId 必須提供" }, { status: 400 });

  }
 
  try {

    const order = await prisma.order.findFirst({

      where: {

        id: orderId,

        // 若只允許本人查詢，把下一行打開

        // customerId: userId,

      },

      include: {

        items: {

          include: { menuItem: true },

        },

        customer: true,           // 如果有 customer 關聯

      },

    });
 
    if (!order) {

      return NextResponse.json(

        { message: "找不到訂單或無權限查看" },

        { status: 404 }

      );

    }
 
    return NextResponse.json(order);       // 200

  } catch (err) {

    console.error("取得訂單錯誤:", err);

    return NextResponse.json(

      { message: "伺服器錯誤", error: String(err) },

      { status: 500 }

    );

  }

}
 