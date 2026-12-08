import express from "express";
import prisma from "../prisma.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      orderBy: { id: "asc" },
    });
    return res.json(products);
  } catch (err) {
    console.error("Fetch products error:", err);
    return res.status(500).json({ error: "Failed to fetch products." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid product ID." });
    }

    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return res.status(404).json({ error: "Product not found." });
    }

    return res.json(product);
  } catch (err) {
    console.error("Fetch product error:", err);
    return res.status(500).json({ error: "Failed to fetch product." });
  }
});

export default router;
