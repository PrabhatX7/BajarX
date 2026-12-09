import type { EntityManager } from "typeorm";
import { Order, OrderStatus } from "../entities/Order.js";
import { OrderItem } from "../entities/OrderItem.js";
import { Product } from "../entities/Product.js";

export const cancelOrder = async (manager: EntityManager, orderId: number) => {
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

  await manager.update(Order, { id: orderId }, { status: OrderStatus.CANCELLED });
};