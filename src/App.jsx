
import { supabase } from './supabase'
import Auth from './Auth'
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const getToken = async () => {
  const { data } = await supabase.auth.getSession();
  console.log(data.session?.access_token);
};
useEffect(() => {
  getToken();
}, []);
  const [activePage, setActivePage] = useState('Dashboard')
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Theme
  const [theme, setTheme] = useState(
    () => localStorage.getItem('shopsaathi-theme') || 'light'
  )

  // Shop Settings
  const [shopName, setShopName] = useState('ShopSaathi Store')
  const [ownerName, setOwnerName] = useState('Shop Owner')
  const [shopPhone, setShopPhone] = useState('')
  const [shopAddress, setShopAddress] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)

  // Inventory
  const [products, setProducts] = useState([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: '',
    quantity: '',
    price: ''
  })
  const [editingProduct, setEditingProduct] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  // Customers
  const [customers, setCustomers] = useState([])
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: ''
  })
  const [editingCustomer, setEditingCustomer] = useState(null)

  // Orders
  const [orders, setOrders] = useState([])
  const [newOrder, setNewOrder] = useState({
    customer_id: '',
    items: [{ product_id: '', quantity: 1 }]
  })

  // Khata
  const [khataEntries, setKhataEntries] = useState([])
  const [newKhata, setNewKhata] = useState({
    customer_id: '',
    amount: '',
    entry_type: 'Credit',
    description: ''
  })

  // AI Assistant
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! 👋 I am your ShopSaathi AI assistant. How can I help you manage your shop today?'
    }
  ])
  const [aiLoading, setAiLoading] = useState(false)

  const [loading, setLoading] = useState(false)

  // Authentication
  useEffect(() => {
    let mounted = true

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession()

      if (error) console.error(error.message)

      if (mounted) {
        setUser(data?.session?.user || null)
        setAuthLoading(false)
      }
    }

    checkSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Theme
  useEffect(() => {
    localStorage.setItem('shopsaathi-theme', theme)
    document.body.className =
      theme === 'dark' ? 'dark-theme' : 'light-theme'
  }, [theme])

  function toggleTheme() {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  // Load Shop Settings
  useEffect(() => {
    if (!user) {
      setShopName('ShopSaathi Store')
      setOwnerName('Shop Owner')
      setShopPhone('')
      setShopAddress('')
      return
    }

    async function loadSettings() {
      const { data, error } = await supabase
        .from('profiles')
        .select('shop_name, owner_name, phone, address')
        .eq('id', user.id)
        .maybeSingle()

      if (error) {
        console.error('Settings loading error:', error.message)
        return
      }

      if (data) {
        setShopName(data.shop_name || 'ShopSaathi Store')
        setOwnerName(data.owner_name || user.user_metadata?.owner_name || 'Shop Owner')
        setShopPhone(data.phone || '')
        setShopAddress(data.address || '')
      } else {
        setOwnerName(user.user_metadata?.owner_name || 'Shop Owner')
      }
    }

    loadSettings()
  }, [user])

  // Save Settings
  async function saveSettings(e) {
    e.preventDefault()

    if (!user) return alert('Please login first!')

    setSavingSettings(true)

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: user.id,
        shop_name: shopName,
        owner_name: ownerName,
        phone: shopPhone,
        address: shopAddress
      }, { onConflict: 'id' })

    setSavingSettings(false)

    if (error) {
      alert('Error saving settings: ' + error.message)
    } else {
      alert('Shop settings saved successfully!')
    }
  }

  // Fetch Inventory
  async function fetchProducts() {
    if (!user) return

    setProductsLoading(true)

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('id', { ascending: true })

    if (error) {
      alert('Could not load products: ' + error.message)
    } else {
      setProducts(data || [])
    }

    setProductsLoading(false)
  }

  // Fetch Customers
  async function fetchCustomers() {
    if (!user) return

    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      alert('Could not load customers: ' + error.message)
    } else {
      setCustomers(data || [])
    }
  }

  // Fetch Orders
  async function fetchOrders() {
    if (!user) return

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('id', { ascending: false })

    if (error) {
      alert('Could not load orders: ' + error.message)
      return
    }

    const orderList = data || []

    const ordersWithItems = await Promise.all(
      orderList.map(async order => {
        const { data: items } = await supabase
          .from('order_items')
          .select('*')
          .eq('order_id', order.id)

        return { ...order, items: items || [] }
      })
    )

    setOrders(ordersWithItems)
  }

  // Fetch Khata
  async function fetchKhata() {
    if (!user) return

    const { data, error } = await supabase
      .from('khata_entries')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      alert('Could not load Khata: ' + error.message)
    } else {
      setKhataEntries(data || [])
    }
  }

  // Load all data after login
  useEffect(() => {
    if (!user) {
      setProducts([])
      setCustomers([])
      setOrders([])
      setKhataEntries([])
      return
    }

    fetchProducts()
    fetchCustomers()
    fetchOrders()
    fetchKhata()
  }, [user])

  // Product CRUD
  async function saveProduct(e) {
    e.preventDefault()

    if (!newProduct.name || !newProduct.price || newProduct.quantity === '') {
      return alert('Please fill all required product details.')
    }

    setLoading(true)

    const productData = {
      name: newProduct.name,
      category: newProduct.category,
      quantity: Number(newProduct.quantity),
      price: Number(newProduct.price)
    }

    let result

    if (editingProduct) {
      result = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)
    } else {
      result = await supabase
        .from('products')
        .insert([{ ...productData, user_id: user.id }])
    }

    setLoading(false)

    if (result.error) {
      alert('Product error: ' + result.error.message)
      return
    }

    setNewProduct({ name: '', category: '', quantity: '', price: '' })
    setEditingProduct(null)
    fetchProducts()
    alert('Product saved successfully!')
  }

  function editProduct(product) {
    setEditingProduct(product)
    setNewProduct({
      name: product.name || '',
      category: product.category || '',
      quantity: product.quantity ?? '',
      price: product.price ?? ''
    })
  }

  async function deleteProduct(id) {
    if (!window.confirm('Delete this product?')) return

    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Could not delete product: ' + error.message)
    } else {
      fetchProducts()
    }
  }

  // Customer CRUD
  async function saveCustomer(e) {
    e.preventDefault()

    if (!newCustomer.name.trim()) {
      return alert('Enter customer name.')
    }

    setLoading(true)

    let result

    if (editingCustomer) {
      result = await supabase
        .from('customers')
        .update(newCustomer)
        .eq('id', editingCustomer.id)
    } else {
      result = await supabase
        .from('customers')
        .insert([{ ...newCustomer, user_id: user.id }])
    }

    setLoading(false)

    if (result.error) {
      alert('Customer error: ' + result.error.message)
      return
    }

    setNewCustomer({ name: '', phone: '' })
    setEditingCustomer(null)
    fetchCustomers()
    alert('Customer saved successfully!')
  }

  function editCustomer(customer) {
    setEditingCustomer(customer)
    setNewCustomer({
      name: customer.name || '',
      phone: customer.phone || ''
    })
  }

  async function deleteCustomer(id) {
    if (!window.confirm('Delete this customer?')) return

    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Could not delete customer: ' + error.message)
    } else {
      fetchCustomers()
    }
  }

  // Order item helpers
  function addOrderItem() {
    setNewOrder(prev => ({
      ...prev,
      items: [...prev.items, { product_id: '', quantity: 1 }]
    }))
  }

  function updateOrderItem(index, field, value) {
    setNewOrder(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    }))
  }

  function removeOrderItem(index) {
    setNewOrder(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }

  // Create Order
  async function saveOrder(e) {
    e.preventDefault()

    if (!newOrder.customer_id || newOrder.items.length === 0) {
      return alert('Select a customer and at least one product.')
    }

    const validItems = newOrder.items.filter(
      item => item.product_id && Number(item.quantity) > 0
    )

    if (validItems.length === 0) {
      return alert('Please select valid products and quantities.')
    }

    let total = 0
    const orderItems = []

    for (const item of validItems) {
      const product = products.find(
        p => String(p.id) === String(item.product_id)
      )

      if (!product) {
        return alert('Selected product not found.')
      }

      const quantity = Number(item.quantity)

      if (quantity > Number(product.quantity)) {
        return alert(`Only ${product.quantity} units available for ${product.name}.`)
      }

      const price = Number(product.price)
      total += price * quantity

      orderItems.push({
        product_id: product.id,
        quantity,
        price
      })
    }

    setLoading(true)

    const { data: order, error } = await supabase
      .from('orders')
      .insert([{
        user_id: user.id,
        customer_id: newOrder.customer_id,
        total_amount: total,
        status: 'Pending'
      }])
      .select()
      .single()

    if (error) {
      setLoading(false)
      alert('Order error: ' + error.message)
      return
    }

    const itemsToInsert = orderItems.map(item => ({
      ...item,
      order_id: order.id
    }))

    const { error: itemError } = await supabase
      .from('order_items')
      .insert(itemsToInsert)

    setLoading(false)

    if (itemError) {
      alert('Order created, but its items could not be saved: ' + itemError.message)
      return
    }

    setNewOrder({
      customer_id: '',
      items: [{ product_id: '', quantity: 1 }]
    })

    fetchOrders()
    alert('Order created successfully!')
  }

  async function updateOrderStatus(id, status) {
    const { error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)

    if (error) {
      alert('Could not update order: ' + error.message)
    } else {
      fetchOrders()
    }
  }

  async function deleteOrder(id) {
    if (!window.confirm('Delete this order?')) return

    const { error: itemError } = await supabase
      .from('order_items')
      .delete()
      .eq('order_id', id)

    if (itemError) {
      alert('Could not delete order items: ' + itemError.message)
      return
    }

    const { error } = await supabase
      .from('orders')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Could not delete order: ' + error.message)
    } else {
      fetchOrders()
    }
  }

  // Khata
  async function saveKhata(e) {
    e.preventDefault()

    if (!newKhata.customer_id || Number(newKhata.amount) <= 0) {
      return alert('Select a customer and enter a valid amount.')
    }

    setLoading(true)

    const { error } = await supabase
      .from('khata_entries')
      .insert([{
        user_id: user.id,
        customer_id: newKhata.customer_id,
        amount: Number(newKhata.amount),
        entry_type: newKhata.entry_type,
        description: newKhata.description
      }])

    setLoading(false)

    if (error) {
      alert('Khata error: ' + error.message)
      return
    }

    setNewKhata({
      customer_id: '',
      amount: '',
      entry_type: 'Credit',
      description: ''
    })

    fetchKhata()
    alert('Khata entry saved!')
  }

  async function deleteKhata(id) {
    if (!window.confirm('Delete this Khata entry?')) return

    const { error } = await supabase
      .from('khata_entries')
      .delete()
      .eq('id', id)

    if (error) {
      alert('Could not delete entry: ' + error.message)
    } else {
      fetchKhata()
    }
  }

  // REAL AI ASSISTANT
  async function sendMessage(e) {
    e.preventDefault()

    const userMessage = message.trim()

    if (!userMessage || aiLoading) return

    const updatedMessages = [
      ...messages,
      {
        role: 'user',
        text: userMessage
      }
    ]

    setMessages(updatedMessages)
    setMessage('')
    setAiLoading(true)

    try {
      // Convert chat history into OpenAI format
      const chatHistory = updatedMessages.map(msg => ({
        role: msg.role,
        content: msg.text
      }))

      // Call Supabase Edge Function
      const { data, error } = await supabase.functions.invoke(
        'shopsaathi-ai',
        {
          body: {
            messages: chatHistory
          }
        }
      )

      // Read detailed error from Supabase response
      if (error) {
        let errorDetails = ''

        if (error.context) {
          try {
            const response = error.context.clone()
            const responseData = await response.json()

            errorDetails =
              responseData.error ||
              responseData.message ||
              JSON.stringify(responseData)
          } catch {
            try {
              errorDetails = await error.context.clone().text()
            } catch {
              errorDetails = ''
            }
          }
        }

        throw new Error(
          errorDetails ||
          error.message ||
          'Could not connect to the AI service.'
        )
      }

      if (data?.error) {
        throw new Error(data.error)
      }

      if (!data?.reply) {
        throw new Error('AI returned an empty response.')
      }

      // Display AI reply
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply
        }
      ])

    } catch (error) {
      console.error('ShopSaathi AI Error:', error)

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text:
            'AI Connection Error:\n' +
            (error.message || 'Unknown error. Check Supabase logs.')
        }
      ])
    } finally {
      setAiLoading(false)
    }
  }

  // Calculations
  const totalProducts = products.length

  const totalStock = products.reduce(
    (sum, p) => sum + Number(p.quantity || 0), 0
  )

  const totalStockValue = products.reduce(
    (sum, p) => sum + Number(p.quantity || 0) * Number(p.price || 0), 0
  )

  const totalSales = orders.reduce(
    (sum, o) => sum + Number(o.total_amount || 0), 0
  )

  const totalCredit = khataEntries
    .filter(k => k.entry_type === 'Credit')
    .reduce((sum, k) => sum + Number(k.amount || 0), 0)

  const totalPayments = khataEntries
    .filter(k => k.entry_type === 'Payment')
    .reduce((sum, k) => sum + Number(k.amount || 0), 0)

  const pendingPayments = totalCredit - totalPayments

  const money = value =>
    '₹' + Number(value || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 2
    })

  const filteredProducts = products.filter(product =>
    (product.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.category || '').toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Styles
  const cardStyle = {
    background: 'var(--card-bg, #ffffff)',
    color: 'var(--text-color, #222222)',
    borderRadius: '12px',
    padding: '18px',
    border: '1px solid var(--border-color, #e5e7eb)',
    marginBottom: '16px'
  }

  const inputStyle = {
    width: '100%',
    padding: '11px',
    borderRadius: '8px',
    border: '1px solid var(--border-color, #ccc)',
    background: 'var(--input-bg, white)',
    color: 'var(--text-color, #222)',
    marginBottom: '12px',
    boxSizing: 'border-box'
  }

  const buttonStyle = {
    padding: '10px 16px',
    border: 'none',
    borderRadius: '8px',
    background: '#16a34a',
    color: 'white',
    cursor: 'pointer',
    marginRight: '7px',
    marginBottom: '7px'
  }

  const pageTitle = {
    fontSize: '25px',
    fontWeight: 'bold',
    marginBottom: '20px'
  }

  // Authentication screen
  if (authLoading) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        Loading ShopSaathi...
      </div>
    )
  }

  if (!user) {
    return <Auth />
  }

  return (
    <div
      className={`app-container ${theme}`}
      style={{
        minHeight: '100vh',
        display: 'flex',
        background: 'var(--app-bg, #f0fdf4)',
        color: 'var(--text-color, #222)'
      }}
    >
      {/* SIDEBAR */}
      <aside
        style={{
          width: '220px',
          minWidth: '220px',
          padding: '20px 12px',
          background: 'var(--sidebar-bg, #14532d)',
          color: 'white',
          minHeight: '100vh',
          boxSizing: 'border-box'
        }}
      >
        <h2 style={{ textAlign: 'center' }}>🛍️ ShopSaathi</h2>

        <p style={{ textAlign: 'center', fontSize: '13px' }}>
          {shopName}
        </p>

        <hr />

        {[
          ['Dashboard', '🏠'],
          ['Inventory', '📦'],
          ['Customers', '👥'],
          ['Orders', '🧾'],
          ['Khata', '📒'],
          ['AI Assistant', '🤖'],
          ['Settings', '⚙️']
        ].map(([page, icon]) => (
          <button
            key={page}
            onClick={() => setActivePage(page)}
            style={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              padding: '12px',
              margin: '5px 0',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              background: activePage === page ? '#16a34a' : 'transparent',
              color: 'white'
            }}
          >
            {icon} {page}
          </button>
        ))}

        <hr />

        <button
          onClick={toggleTheme}
          style={{ ...buttonStyle, width: '100%', background: '#475569' }}
        >
          {theme === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode'}
        </button>

        <button
          onClick={async () => {
            await supabase.auth.signOut()
          }}
          style={{ ...buttonStyle, width: '100%', background: '#dc2626' }}
        >
          🚪 Logout
        </button>
      </aside>

      {/* MAIN CONTENT */}
      <main style={{ flex: 1, padding: '25px', minWidth: 0 }}>
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '25px'
        }}>
          <h2>{activePage}</h2>
          <span>Welcome, {ownerName}</span>
        </header>

        {/* DASHBOARD */}
        {activePage === 'Dashboard' && (
          <section>
            <h2 style={pageTitle}>Shop Overview</h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '15px'
            }}>
              {[
                ['Total Products', totalProducts, '📦'],
                ['Total Stock', totalStock, '🏷️'],
                ['Total Customers', customers.length, '👥'],
                ['Total Orders', orders.length, '🧾'],
                ['Total Sales', money(totalSales), '💰'],
                ['Stock Value', money(totalStockValue), '📊'],
                ['Pending Payments', money(pendingPayments), '📒']
              ].map(([label, value, icon]) => (
                <div key={label} style={cardStyle}>
                  <h3>{icon} {label}</h3>
                  <h2>{value}</h2>
                </div>
              ))}
            </div>

            <div style={cardStyle}>
              <h3>Recent Orders</h3>

              {orders.length === 0 ? (
                <p>No orders available yet.</p>
              ) : (
                orders.slice(0, 5).map(order => (
                  <p key={order.id}>
                    Order #{order.id} — {money(order.total_amount)} — {order.status}
                  </p>
                ))
              )}
            </div>
          </section>
        )}

        {/* INVENTORY */}
        {activePage === 'Inventory' && (
          <section>
            <h2 style={pageTitle}>Inventory Management</h2>

            <form onSubmit={saveProduct} style={cardStyle}>
              <h3>{editingProduct ? 'Edit Product' : 'Add New Product'}</h3>

              <input
                style={inputStyle}
                placeholder="Product Name"
                value={newProduct.name}
                onChange={e => setNewProduct({
                  ...newProduct, name: e.target.value
                })}
                required
              />

              <input
                style={inputStyle}
                placeholder="Category"
                value={newProduct.category}
                onChange={e => setNewProduct({
                  ...newProduct, category: e.target.value
                })}
              />

              <input
                style={inputStyle}
                type="number"
                min="0"
                placeholder="Quantity"
                value={newProduct.quantity}
                onChange={e => setNewProduct({
                  ...newProduct, quantity: e.target.value
                })}
                required
              />

              <input
                style={inputStyle}
                type="number"
                min="0"
                step="0.01"
                placeholder="Price"
                value={newProduct.price}
                onChange={e => setNewProduct({
                  ...newProduct, price: e.target.value
                })}
                required
              />

              <button style={buttonStyle} disabled={loading}>
                {loading ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
              </button>

              {editingProduct && (
                <button
                  type="button"
                  style={{ ...buttonStyle, background: '#64748b' }}
                  onClick={() => {
                    setEditingProduct(null)
                    setNewProduct({ name: '', category: '', quantity: '', price: '' })
                  }}
                >
                  Cancel
                </button>
              )}
            </form>

            <input
              style={inputStyle}
              placeholder="Search products..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />

            <div style={cardStyle}>
              <h3>Product List</h3>

              {productsLoading ? <p>Loading products...</p> :
                filteredProducts.length === 0 ? <p>No products found.</p> :
                filteredProducts.map(product => (
                  <div
                    key={product.id}
                    style={{
                      borderBottom: '1px solid #ddd',
                      padding: '12px 0'
                    }}
                  >
                    <strong>{product.name}</strong>
                    <p>Category: {product.category || 'N/A'}</p>
                    <p>Quantity: {product.quantity}</p>
                    <p>Price: {money(product.price)}</p>

                    <button
                      style={buttonStyle}
                      onClick={() => editProduct(product)}
                    >
                      Edit
                    </button>

                    <button
                      style={{ ...buttonStyle, background: '#dc2626' }}
                      onClick={() => deleteProduct(product.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* CUSTOMERS */}
        {activePage === 'Customers' && (
          <section>
            <h2 style={pageTitle}>Customer Management</h2>

            <form onSubmit={saveCustomer} style={cardStyle}>
              <h3>{editingCustomer ? 'Edit Customer' : 'Add Customer'}</h3>

              <input
                style={inputStyle}
                placeholder="Customer Name"
                value={newCustomer.name}
                onChange={e => setNewCustomer({
                  ...newCustomer, name: e.target.value
                })}
                required
              />

              <input
                style={inputStyle}
                placeholder="Phone Number"
                value={newCustomer.phone}
                onChange={e => setNewCustomer({
                  ...newCustomer, phone: e.target.value
                })}
              />

              <button style={buttonStyle} disabled={loading}>
                {editingCustomer ? 'Update Customer' : 'Add Customer'}
              </button>

              {editingCustomer && (
                <button
                  type="button"
                  style={{ ...buttonStyle, background: '#64748b' }}
                  onClick={() => {
                    setEditingCustomer(null)
                    setNewCustomer({ name: '', phone: '' })
                  }}
                >
                  Cancel
                </button>
              )}
            </form>

            <div style={cardStyle}>
              <h3>Customer List</h3>

              {customers.length === 0 ? <p>No customers added.</p> :
                customers.map(customer => (
                  <div
                    key={customer.id}
                    style={{ padding: '12px 0', borderBottom: '1px solid #ddd' }}
                  >
                    <strong>{customer.name}</strong>
                    <p>Phone: {customer.phone || 'N/A'}</p>

                    <button
                      style={buttonStyle}
                      onClick={() => editCustomer(customer)}
                    >
                      Edit
                    </button>

                    <button
                      style={{ ...buttonStyle, background: '#dc2626' }}
                      onClick={() => deleteCustomer(customer.id)}
                    >
                      Delete
                    </button>
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* ORDERS */}
        {activePage === 'Orders' && (
          <section>
            <h2 style={pageTitle}>Order Management</h2>

            <form onSubmit={saveOrder} style={cardStyle}>
              <h3>Create New Order</h3>

              <label>Select Customer</label>
              <select
                style={inputStyle}
                value={newOrder.customer_id}
                onChange={e => setNewOrder({
                  ...newOrder, customer_id: e.target.value
                })}
                required
              >
                <option value="">Choose Customer</option>
                {customers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>

              <h4>Products</h4>

              {newOrder.items.map((item, index) => (
                <div key={index} style={{
                  border: '1px solid #ddd',
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '10px'
                }}>
                  <select
                    style={inputStyle}
                    value={item.product_id}
                    onChange={e => updateOrderItem(
                      index, 'product_id', e.target.value
                    )}
                    required
                  >
                    <option value="">Select Product</option>
                    {products.map(product => (
                      <option key={product.id} value={product.id}>
                        {product.name} — {money(product.price)}
                      </option>
                    ))}
                  </select>

                  <input
                    style={inputStyle}
                    type="number"
                    min="1"
                    placeholder="Quantity"
                    value={item.quantity}
                    onChange={e => updateOrderItem(
                      index, 'quantity', e.target.value
                    )}
                    required
                  />

                  {newOrder.items.length > 1 && (
                    <button
                      type="button"
                      style={{ ...buttonStyle, background: '#dc2626' }}
                      onClick={() => removeOrderItem(index)}
                    >
                      Remove Product
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                style={{ ...buttonStyle, background: '#059669' }}
                onClick={addOrderItem}
              >
                + Add Another Product
              </button>

              <button style={buttonStyle} disabled={loading}>
                {loading ? 'Creating...' : 'Create Order'}
              </button>
            </form>

            <div style={cardStyle}>
              <h3>All Orders</h3>

              {orders.length === 0 ? <p>No orders available.</p> :
                orders.map(order => {
                  const customer = customers.find(
                    c => String(c.id) === String(order.customer_id)
                  )

                  return (
                    <div
                      key={order.id}
                      style={{ padding: '12px 0', borderBottom: '1px solid #ddd' }}
                    >
                      <strong>Order #{order.id}</strong>
                      <p>Customer: {customer?.name || 'Customer'}</p>
                      <p>Total: {money(order.total_amount)}</p>
                      <p>Status: {order.status}</p>

                      <select
                        style={inputStyle}
                        value={order.status || 'Pending'}
                        onChange={e => updateOrderStatus(order.id, e.target.value)}
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>

                      <button
                        style={{ ...buttonStyle, background: '#dc2626' }}
                        onClick={() => deleteOrder(order.id)}
                      >
                        Delete Order
                      </button>
                    </div>
                  )
                })}
            </div>
          </section>
        )}

        {/* KHATA */}
        {activePage === 'Khata' && (
          <section>
            <h2 style={pageTitle}>Customer Khata</h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '12px'
            }}>
              <div style={cardStyle}>
                <h3>Total Credit</h3>
                <h2>{money(totalCredit)}</h2>
              </div>

              <div style={cardStyle}>
                <h3>Total Payments</h3>
                <h2>{money(totalPayments)}</h2>
              </div>

              <div style={cardStyle}>
                <h3>Balance</h3>
                <h2>{money(pendingPayments)}</h2>
              </div>
            </div>

            <form onSubmit={saveKhata} style={cardStyle}>
              <h3>Add Khata Entry</h3>

              <select
                style={inputStyle}
                value={newKhata.customer_id}
                onChange={e => setNewKhata({
                  ...newKhata, customer_id: e.target.value
                })}
                required
              >
                <option value="">Select Customer</option>
                {customers.map(customer => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>

              <input
                style={inputStyle}
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Amount"
                value={newKhata.amount}
                onChange={e => setNewKhata({
                  ...newKhata, amount: e.target.value
                })}
                required
              />

              <select
                style={inputStyle}
                value={newKhata.entry_type}
                onChange={e => setNewKhata({
                  ...newKhata, entry_type: e.target.value
                })}
              >
                <option value="Credit">Credit (Customer owes money)</option>
                <option value="Payment">Payment (Customer paid money)</option>
              </select>

              <input
                style={inputStyle}
                placeholder="Description"
                value={newKhata.description}
                onChange={e => setNewKhata({
                  ...newKhata, description: e.target.value
                })}
              />

              <button style={buttonStyle} disabled={loading}>
                Save Khata Entry
              </button>
            </form>

            <div style={cardStyle}>
              <h3>Khata History</h3>

              {khataEntries.length === 0 ? <p>No Khata entries found.</p> :
                khataEntries.map(entry => {
                  const customer = customers.find(
                    c => String(c.id) === String(entry.customer_id)
                  )

                  return (
                    <div
                      key={entry.id}
                      style={{ padding: '12px 0', borderBottom: '1px solid #ddd' }}
                    >
                      <strong>{customer?.name || 'Customer'}</strong>
                      <p>Type: {entry.entry_type}</p>
                      <p>Amount: {money(entry.amount)}</p>
                      <p>Description: {entry.description || 'N/A'}</p>
                      <p>Date: {entry.created_at ? new Date(entry.created_at).toLocaleDateString() : 'N/A'}</p>

                      <button
                        style={{ ...buttonStyle, background: '#dc2626' }}
                        onClick={() => deleteKhata(entry.id)}
                      >
                        Delete
                      </button>
                    </div>
                  )
                })}
            </div>
          </section>
        )}

        {/* AI ASSISTANT */}
        {activePage === 'AI Assistant' && (
          <section>
            <h2 style={pageTitle}>ShopSaathi AI Assistant 🤖</h2>

            <div style={{
              ...cardStyle,
              minHeight: '450px',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ flex: 1, marginBottom: '15px' }}>
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      marginBottom: '12px',
                      maxWidth: '80%',
                      marginLeft: msg.role === 'user' ? 'auto' : '0',
                      background: msg.role === 'user' ? '#dcfce7' : '#f0fdf4',
                      color: '#183329',
                      border: '1px solid #bbf7d0',
                      overflowWrap: 'anywhere'
                    }}
                  >
                    <strong>
                      {msg.role === 'user' ? 'You' : '🤖 ShopSaathi AI'}
                    </strong>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</p>
                  </div>
                ))}

                {aiLoading && (
                  <div style={{
                    padding: '12px',
                    background: '#f0fdf4',
                    borderRadius: '10px',
                    color: '#14532d',
                    width: 'fit-content'
                  }}>
                    🤖 ShopSaathi is thinking...
                  </div>
                )}
              </div>

              <form onSubmit={sendMessage}>
                <input
                  style={inputStyle}
                  placeholder="Ask anything about your shop..."
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  disabled={aiLoading}
                />

                <button
                  type="submit"
                  style={{
                    ...buttonStyle,
                    width: '100%',
                    padding: '13px',
                    opacity: aiLoading ? 0.6 : 1
                  }}
                  disabled={aiLoading || !message.trim()}
                >
                  {aiLoading ? 'AI is replying...' : '➤ Send Message'}
                </button>
              </form>
            </div>

            <p>Powered by ShopSaathi AI.</p>
          </section>
        )}

        {/* SETTINGS */}
        {activePage === 'Settings' && (
          <section>
            <h2 style={pageTitle}>Shop Settings ⚙️</h2>

            <form onSubmit={saveSettings} style={cardStyle}>
              <h3>Shop Information</h3>

              <label>Shop Name</label>
              <input
                style={inputStyle}
                value={shopName}
                onChange={e => setShopName(e.target.value)}
                placeholder="Enter shop name"
                required
              />

              <label>Owner Name</label>
              <input
                style={inputStyle}
                value={ownerName}
                onChange={e => setOwnerName(e.target.value)}
                placeholder="Enter owner name"
                required
              />

              <label>Phone Number</label>
              <input
                style={inputStyle}
                value={shopPhone}
                onChange={e => setShopPhone(e.target.value)}
                placeholder="Enter phone number"
              />

              <label>Shop Address</label>
              <textarea
                style={{ ...inputStyle, minHeight: '90px' }}
                value={shopAddress}
                onChange={e => setShopAddress(e.target.value)}
                placeholder="Enter shop address"
              />

              <button style={buttonStyle} disabled={savingSettings}>
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>
            </form>

            <div style={cardStyle}>
              <h3>Saved Shop Details</h3>
              <p><strong>Shop:</strong> {shopName}</p>
              <p><strong>Owner:</strong> {ownerName}</p>
              <p><strong>Phone:</strong> {shopPhone || 'Not provided'}</p>
              <p><strong>Address:</strong> {shopAddress || 'Not provided'}</p>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
