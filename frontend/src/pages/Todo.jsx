import React, { useState } from 'react'

export default function Todo(){
  const [tasks, setTasks] = useState([
    { cat: 'Backend', items: [
      { id: 1, text: 'Express server & Structure', done: true },
      { id: 2, text: 'SQLite Database & Sequelize Models', done: true },
      { id: 3, text: 'JWT Authentication (Login/Register)', done: true },
      { id: 4, text: 'Seed Script (150 IMFL Products)', done: true },
      { id: 5, text: 'Excel Upload API (Stock vs Sales detection)', done: true },
      { id: 6, text: 'Sales Prediction (TF.js linear regression)', done: true },
      { id: 7, text: 'Expenses API', done: true },
      { id: 8, text: 'Cron Job (Low stock alerts)', done: true },
    ]},
    { cat: 'Frontend', items: [
      { id: 10, text: 'Login Page', done: true },
      { id: 11, text: 'Shop Dashboard (Charts & Stocks)', done: true },
      { id: 12, text: 'Inventory List (Filtering)', done: true },
      { id: 13, text: 'Excel Upload UI (Drag & Drop)', done: true },
      { id: 14, text: 'POS Interface (Grid + Cart)', done: true },
      { id: 15, text: 'Expenses & Cash Entry Page', done: true },
      { id: 16, text: 'Notifications UI', done: true },
      { id: 17, text: 'Analytics Page (Forecasts)', done: true },
      { id: 18, text: 'Admin Shops List', done: true },
    ]}
  ])

  const toggle = (catIndex, itemId) => {
    const newTasks = [...tasks];
    const item = newTasks[catIndex].items.find(i=>i.id===itemId);
    if(item) item.done = !item.done;
    setTasks(newTasks);
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold mb-6">Project Tasks & Status</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tasks.map((cat, cIdx) => (
          <div key={cat.cat} className="bg-white shadow rounded-lg p-4">
            <h3 className="font-bold text-xl mb-4 border-b pb-2">{cat.cat}</h3>
            <ul className="space-y-2">
              {cat.items.map(item => (
                <li key={item.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded" onClick={()=>toggle(cIdx, item.id)}>
                  <input type="checkbox" checked={item.done} readOnly className="h-5 w-5 text-blue-600" />
                  <span className={item.done ? 'line-through text-gray-500' : 'text-gray-800'}>{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}