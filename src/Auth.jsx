
import { useState } from 'react'
import { supabase } from './supabase'

function Auth() {
  const [isSignup, setIsSignup] = useState(false)
  const [ownerName, setOwnerName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      if (isSignup) {
        if (!ownerName.trim()) {
          setError('Please enter your name.')
          return
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              owner_name: ownerName.trim()
            }
          }
        })

        if (error) throw error

        if (data.session) {
          setSuccess('Account created successfully!')
        } else {
          setSuccess('Account created! Please check your email and confirm your account before logging in.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      background: '#f0f7f2',
      padding: '20px'
    }}>
      <form
        onSubmit={handleSubmit}
        style={{
          background: 'white',
          padding: '35px',
          borderRadius: '15px',
          width: '100%',
          maxWidth: '400px',
          boxShadow: '0 5px 20px #00000015'
        }}
      >
        <h1 style={{ textAlign: 'center', color: '#237a45' }}>
          🌿 ShopSaathi
        </h1>

        <h2 style={{ textAlign: 'center' }}>
          {isSignup ? 'Create Account' : 'Welcome Back'}
        </h2>

        <p style={{ textAlign: 'center', color: '#666' }}>
          {isSignup
            ? 'Register your shop to get started'
            : 'Login to manage your shop'}
        </p>

        {isSignup && (
          <input
            type="text"
            placeholder="Owner Name"
            value={ownerName}
            onChange={e => setOwnerName(e.target.value)}
            required
            style={inputStyle}
          />
        )}

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          style={inputStyle}
        />

        <input
          type="password"
          placeholder="Password (minimum 6 characters)"
          value={password}
          onChange={e => setPassword(e.target.value)}
          minLength={6}
          required
          style={inputStyle}
        />

        {error && (
          <p style={{ color: 'red' }}>{error}</p>
        )}

        {success && (
          <p style={{ color: 'green' }}>{success}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px',
            background: '#237a45',
            color: 'white',
            border: 'none',
            borderRadius: '7px',
            cursor: 'pointer',
            marginTop: '10px'
          }}
        >
          {loading
            ? 'Please wait...'
            : isSignup
              ? 'Sign Up'
              : 'Login'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '20px' }}>
          {isSignup
            ? 'Already have an account?'
            : "Don't have an account?"}
          {' '}
          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup)
              setError('')
              setSuccess('')
            }}
            style={{
              color: '#237a45',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            {isSignup ? 'Login' : 'Sign Up'}
          </button>
        </p>
      </form>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  padding: '12px',
  marginTop: '15px',
  boxSizing: 'border-box',
  border: '1px solid #ccc',
  borderRadius: '7px'
}

export default Auth
