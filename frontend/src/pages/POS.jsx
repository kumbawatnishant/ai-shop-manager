import React, { useState } from 'react'
import { useParams } from 'react-router-dom'
import ProductGrid from '../components/ProductGrid'
import CartSidebar from '../components/CartSidebar'

export default function POS(){
  const { shopId } = useParams()
  const [cart, setCart] = useState([])

  const addToCart = (product) => {
    setCart(prev => {
      const existingIdx = prev.findIndex(item => item.productId === product.productId && item.sizeLabel === product.sizeLabel);
      if (existingIdx > -1) {
        const copy = [...prev];
        copy[existingIdx].qty += 1;
        return copy;
      }
      return [...prev, { ...product, qty: 1 }];
    })
  }

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden">
      {/* Left: Product Grid */}
      <div className="flex-1 overflow-y-auto bg-gray-100 border-r">
        <ProductGrid shopId={shopId} onAdd={addToCart} />
      </div>
      {/* Right: Cart Sidebar */}
      <CartSidebar shopId={shopId} cart={cart} setCart={setCart} />
    </div>
  )
}