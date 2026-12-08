import express from "express";
import Stripe from "stripe";
import prisma from "../prisma.js";
import requireAuth from "../middleware/auth.js";

const router = express.Router();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

router.post("/create-checkout-session", requireAuth, async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;

    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      return res.status(400).json({ error: "Your cart is empty." });
    }

    for (const item of cartItems) {
      if (item.quantity > item.product.stock) {
        return res.status(400).json({
          error: `Insufficient stock for ${item.product.name}.`,
        });
      }
    }

    const lineItems = cartItems.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.product.name,
          description: item.product.description || undefined,
          images: item.product.image ? [item.product.image] : [],
        },
        unit_amount: Math.round(Number(item.product.price) * 100),
      },
      quantity: item.quantity,
    }));

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

    const session = await stripe.checkout.sessions.create({
      allowed_payment_method_types: ["card"],
      mode: "payment",
      line_items: lineItems,
      client_reference_id: String(userId),
      metadata: {
        userId: String(userId),
      },
      success_url: `${clientUrl}/order-confirmation?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/cart`,
    });

    return res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("Create checkout session error:", err);
    return res
      .status(500)
      .json({ error: "Failed to create checkout session." });
  }
});

export default router;
