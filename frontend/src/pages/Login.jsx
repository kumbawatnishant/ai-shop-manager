import React, { useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

export default function Login(){
  const [email,setEmail] = useState('demo@example.com')
  const [password,setPassword] = useState('secret')
  const [msg,setMsg] = useState('')
  const navigate = useNavigate()

  const submit = async e => {
    e.preventDefault()
    try {
      const r = await axios.post('/api/auth/login',{ email, password })
      const token = r.data.token
      const user = r.data.user || {}
      if (token) {
        localStorage.setItem('token', token)
        localStorage.setItem('shopId', String(user.shopId || 1))
        localStorage.setItem('user', JSON.stringify(user))
        axios.defaults.headers.common['Authorization'] = `Bearer ${token.trim()}`
        setMsg('Logged in')
        // redirect to dashboard for the user's shop
        const shop = user.shopId || 1
        navigate(`/shop/${shop}/dashboard`)
      } else {
        setMsg('No token returned from server')
      }
    } catch (err) {
      // build a helpful error message: prefer server-provided error, then status+body, else generic message
      if (err.response) {
        const serverMsg = err.response.data?.error || (typeof err.response.data === 'string' ? err.response.data : JSON.stringify(err.response.data||{}))
        setMsg(`${err.response.status} ${err.response.statusText || ''} — ${serverMsg}`)
      } else {
        setMsg(err.message)
      }
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form onSubmit={submit} className="p-6 bg-white rounded shadow w-full max-w-md">
        <h2 className="text-lg font-bold mb-4">Sign in</h2>
        <input placeholder="email" className="w-full p-2 border mb-2" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="password" type="password" className="w-full p-2 border mb-2" value={password} onChange={e=>setPassword(e.target.value)} />
        <button className="w-full bg-blue-600 text-white p-2 rounded">Sign in</button>
        <div className="mt-2 text-sm text-red-600">{msg}</div>
      </form>
    </div>
  )
}
