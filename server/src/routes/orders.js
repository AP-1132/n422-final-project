import express from "express";
import Stripe from "stripe";
import prisma from "../prisma.js";
import requireAuth from "../middleware/auth.js";

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.use(requireAuth);

function formatOrder(order) {
  return {
    ...order,
    items: order.orderItems ?? [],
  };
}

router.post("/verify-session", async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;
    const { sessionId } = req.body;

    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ error: "Stripe sessionId is required." });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return res.status(400).json({ error: "Payment has not been completed." });
    }

    if (session.metadata?.userId !== String(userId)) {
      return res
        .status(403)
        .json({ error: "Session does not belong to this user." });
    }

    const order = await prisma.$transaction(async (tx) => {
      const cartItems = await tx.cartItem.findMany({
        where: { userId },
        include: { product: true },
      });

      if (cartItems.length === 0) {
        const latestOrder = await tx.order.findFirst({
          where: { userId },
          include: {
            orderItems: { include: { product: true } },
          },
          orderBy: { createdAt: "desc" },
        });

        if (latestOrder) {
          return latestOrder;
        }
        throw new Error("EMPTY_CART");
      }

      const total = cartItems.reduce(
        (sum, item) => sum + Number(item.product.price) * item.quantity,
        0,
      );

      const createdOrder = await tx.order.create({
        data: {
          userId,
          total,
          orderItems: {
            create: cartItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.product.price,
            })),
          },
        },
        include: {
          orderItems: { include: { product: true } },
        },
      });

      for (const item of cartItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
          },
        });
      }

      await tx.cartItem.deleteMany({
        where: { userId },
      });

      return createdOrder;
    });

    return res.status(201).json({ order: formatOrder(order) });
  } catch (err) {
    if (err.message === "EMPTY_CART") {
      return res
        .status(400)
        .json({ error: "Cart is empty or order already processed." });
    }
    console.error("Verify session error:", err);
    return res
      .status(500)
      .json({ error: "Failed to verify payment and create order." });
  }
});

router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;

    const orders = await prisma.order.findMany({
      where: { userId },
      include: {
        orderItems: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json(orders.map(formatOrder));
  } catch (err) {
    console.error("Fetch orders error:", err);
    return res.status(500).json({ error: "Failed to fetch order history." });
  }
});

export default router;
