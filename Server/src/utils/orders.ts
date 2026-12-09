import { Not } from "typeorm";
import type { EntityManager } from "typeorm";
import { Order, OrderStatus } from "../entities/Order.js";
import { OrderItem } from "../entities/OrderItem.js";
import { Product } from "../entities/Product.js";

export const cancelOrder = async (manager: EntityManager, orderId: number) => {
  // Cancel first, in one atomic step. If it was already cancelled, do nothing (no double stock restore).
  const claimed = await manager.update(
    Order,
    { id: orderId, status: Not(OrderStatus.CANCELLED) },
    { status: OrderStatus.CANCELLED }
  );
  if (!claimed.affected) return;

  const items = await manager.find(OrderItem, {
    where: { order: { id: orderId } },
    relations: { product: true },
  });

  for (const item of items) {
    if (item.product) {
      await manager
        .createQueryBuilder()
        .update(Product)
        .set({ stock: () => "stock + :qty" })
        .setParameter("qty", item.quantity)
        .where("id = :id", { id: item.product.id })
        .execute();
    }
  }
};