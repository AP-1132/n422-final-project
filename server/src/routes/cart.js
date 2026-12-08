import express from "express";
import prisma from "../prisma.js";
import requireAuth from "../middleware/auth.js";

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;

    const items = await prisma.cartItem.findMany({
      where: { userId },
      include: { product: true },
      orderBy: { id: "asc" },
    });

    return res.json(items);
  } catch (err) {
    console.error("Get cart error:", err);
    return res.status(500).json({ error: "Failed to load cart." });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;
    const productId = Number(req.body.productId);
    const quantity =
      req.body.quantity !== undefined ? Number(req.body.quantity) : 1;

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: "Valid productId is required." });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res
        .status(400)
        .json({ error: "Quantity must be a positive integer." });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: { userId, productId },
    });

    const newQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    if (newQuantity > product.stock) {
      return res.status(400).json({
        error: `Only ${product.stock} unit(s) available in stock.`,
      });
    }

    const cartItem = existingItem
      ? await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: newQuantity },
          include: { product: true },
        })
      : await prisma.cartItem.create({
          data: {
            userId,
            productId,
            quantity: newQuantity,
          },
          include: { product: true },
        });

    return res.status(201).json(cartItem);
  } catch (err) {
    console.error("Add to cart error:", err);
    return res.status(500).json({ error: "Failed to add item to cart." });
  }
});

router.patch("/:itemId", async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;
    const itemId = Number(req.params.itemId);
    const quantity = Number(req.body.quantity);

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid cart item ID." });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({ error: "Quantity must be at least 1." });
    }

    const existingItem = await prisma.cartItem.findFirst({
      where: { id: itemId, userId },
      include: { product: true },
    });

    if (!existingItem) {
      return res.status(404).json({ error: "Cart item not found." });
    }

    if (quantity > existingItem.product.stock) {
      return res.status(400).json({
        error: `Only ${existingItem.product.stock} unit(s) available in stock.`,
      });
    }

    const updated = await prisma.cartItem.update({
      where: { id: existingItem.id },
      data: { quantity },
      include: { product: true },
    });

    return res.json(updated);
  } catch (err) {
    console.error("Update cart error:", err);
    return res.status(500).json({ error: "Failed to update cart item." });
  }
});

router.delete("/:itemId", async (req, res) => {
  try {
    const userId = req.user.userId ?? req.user.id;
    const itemId = Number(req.params.itemId);

    if (!Number.isInteger(itemId) || itemId <= 0) {
      return res.status(400).json({ error: "Invalid cart item ID." });
    }

    const deleted = await prisma.cartItem.deleteMany({
      where: { id: itemId, userId },
    });

    if (deleted.count === 0) {
      return res.status(404).json({ error: "Cart item not found." });
    }

    return res.json({ message: "Item removed from cart." });
  } catch (err) {
    console.error("Delete cart item error:", err);
    return res.status(500).json({ error: "Failed to remove item from cart." });
  }
});

export default router;
