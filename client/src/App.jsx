import { useEffect, useState } from 'react'
import './App.css'

const API = 'https://krikbuzz-live-tx3u.onrender.com'

function App() {
  const [match, setMatch] = useState(null)
  const [score, setScore] = useState(null)
  const [commentary, setCommentary] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [authMode, setAuthMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [user, setUser] = useState(null)

  const [bucket, setBucket] = useState('6-10')
  const [chatMessage, setChatMessage] = useState('')
  const [askQuestion, setAskQuestion] = useState('')
  const [askAnswer, setAskAnswer] = useState('')
  const [busy, setBusy] = useState(false)

  // Load live match
  useEffect(() => {
    async function loadMatch() {
      try {
        const response = await fetch(API + '/api/matches')
        const data = await response.json()

        if (!data.success || !data.matches?.length) {
          throw new Error('No matches available')
        }

        const liveMatch =
          data.matches.find(item => item.status === 'live') ||
          data.matches[0]

        setMatch(liveMatch)
        setError('')
      } catch (err) {
        setError('Cannot connect to the backend. Check that the server is running.')
      }
    }

    loadMatch()
  }, [])

  // Refresh score and commentary
  useEffect(() => {
    if (!match) return

    let active = true

    async function loadLiveData() {
      try {
        const [scoreResponse, commentaryResponse] = await Promise.all([
          fetch(API + '/api/score/' + match.id),
          fetch(API + '/api/commentary/' + match.id)
        ])

        const scoreData = await scoreResponse.json()
        const commentaryData = await commentaryResponse.json()

        if (!active) return

        if (scoreData.success) {
          setScore(scoreData.scoreboard)
        }

        if (commentaryData.success) {
          const items =
            commentaryData.commentary ||
            commentaryData.comments ||
            commentaryData.data ||
            []

          setCommentary(
            Array.isArray(items)
              ? items
              : typeof items === 'string'
                ? [items]
                : []
          )
        }

        setError('')
      } catch (err) {
        if (active) {
          setError('Unable to load live match data.')
        }
      }
    }

    loadLiveData()
    const timer = setInterval(loadLiveData, 3000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [match])

  // Refresh leaderboard and chat
  useEffect(() => {
    if (!match) return

    let active = true

    async function loadCommunityData() {
      try {
        const [leaderboardResponse, chatResponse] = await Promise.all([
          fetch(API + '/api/predictions/leaderboard/' + match.id),
          fetch(API + '/api/chat/' + match.id)
        ])

        const leaderboardData = await leaderboardResponse.json()
        const chatData = await chatResponse.json()

        if (!active) return

        if (leaderboardData.success) {
          setLeaderboard(leaderboardData.leaderboard || [])
        }

        if (chatData.success) {
          setMessages(chatData.messages || chatData.chats || [])
        }
      } catch (err) {
        // Retry automatically on next refresh.
      }
    }

    loadCommunityData()
    const timer = setInterval(loadCommunityData, 5000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [match])

  // Register or login
  async function handleAuth(event) {
    event.preventDefault()
    setBusy(true)
    setNotice('')
    setError('')

    try {
      if (authMode === 'register') {
        const registerResponse = await fetch(API + '/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password })
        })

        const registerData = await registerResponse.json()

        if (!registerResponse.ok || !registerData.success) {
          throw new Error(registerData.message || 'Registration failed')
        }

        setNotice('Registration successful. Logging you in...')
      }

      const loginResponse = await fetch(API + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const loginData = await loginResponse.json()

      if (!loginResponse.ok || !loginData.success) {
        throw new Error(loginData.message || 'Login failed')
      }

      setToken(loginData.token)
      setUser(loginData.user)
      setName(loginData.user.name || name)
      setNotice('Welcome! You are now logged in.')
      setPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Submit prediction
  async function submitPrediction(event) {
    event.preventDefault()

    if (!token || !match || !score) {
      setNotice('Please log in before submitting a prediction.')
      return
    }

    const overParts = String(score.overs || '0.0').split('.')
    const completedOvers = Number(overParts[0]) || 0
    const ballsInOver = Number(overParts[1]) || 0
    const legalBalls = completedOvers * 6 + ballsInOver
    const overNumber = Math.floor(legalBalls / 6) + 1
    const innings = Number(score.innings) || 1

    setBusy(true)
    setNotice('')
    setError('')

    try {
      const response = await fetch(API + '/api/predictions/' + match.id, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token
        },
        body: JSON.stringify({
          innings,
          over_number: overNumber,
          bucket
        })
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Prediction could not be submitted')
      }

      setNotice('Your prediction was submitted successfully!')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Send fan chat message
  async function sendMessage(event) {
    event.preventDefault()

    if (!token) {
      setNotice('Please log in before sending a message.')
      return
    }

    if (!chatMessage.trim() || !match) return

    setBusy(true)
    setNotice('')
    setError('')

    try {
      const response = await fetch(API + '/api/chat/' + match.id, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token
        },
        body: JSON.stringify({ message: chatMessage.trim() })
      })

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Message could not be sent')
      }

      setChatMessage('')

      const chatResponse = await fetch(API + '/api/chat/' + match.id)
      const chatData = await chatResponse.json()

      if (chatData.success) {
        setMessages(chatData.messages || chatData.chats || [])
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Ask AI about the match
  async function handleAskMatch(event) {
    event.preventDefault()

    if (!match || !askQuestion.trim()) return

    setBusy(true)
    setError('')
    setAskAnswer('Thinking...')

    try {
      const response = await fetch(
        API + '/api/ask-match/' + match.id,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            question: askQuestion.trim()
          })
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to get an answer')
      }

      setAskAnswer(data.answer)
    } catch (err) {
      setAskAnswer('')
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Logout
  function logout() {
    setToken('')
    setUser(null)
    setNotice('You have logged out.')
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🏏 Krikbuzz Live</h1>
        <span className="live-status">● LIVE</span>
      </header>

      <nav className="navbar">
        <a href="#score">Score</a>
        <a href="#commentary">Commentary</a>
        <a href="#predictions">Predictions</a>
        <a href="#leaderboard">Leaderboard</a>
        <a href="#chat">Fan Chat</a>
        <a href="#ask-match">Ask Match</a>
      </nav>

      <main>
        {error && <p className="error-message">{error}</p>}
        {notice && <p className="notice-message">{notice}</p>}

        <section className="match-card" id="score">
          <p className="match-label">LIVE MATCH • DEMO</p>

          <h2>
            {match
              ? match.team_a + ' vs ' + match.team_b
              : 'Loading match...'}
          </h2>

          <p className="match-info">T20 International</p>

          <div className="score">
            <div>
              <h3>{match ? match.team_a : 'Team A'}</h3>
              <p>
                {score
                  ? score.runs + '/' + score.wickets
                  : 'Loading...'}
              </p>
              <span>
                {score ? score.overs + ' Overs' : 'Please wait'}
              </span>
            </div>

            <div className="versus">VS</div>

            <div>
              <h3>{match ? match.team_b : 'Team B'}</h3>
              <p>
                {score && Number(score.innings) === 2
                  ? 'Batting now'
                  : 'Yet to bat'}
              </p>
              <span>
                {score && Number(score.innings) === 2
                  ? 'Second innings'
                  : 'Second innings'}
              </span>
            </div>
          </div>

          <p className="match-message">
            {score
              ? 'Run Rate: ' + score.run_rate
              : 'Waiting for live score...'}
          </p>
        </section>

        <section className="content-card" id="commentary">
          <h2>Ball-by-Ball Commentary</h2>

          {commentary.length > 0 ? (
            commentary.map((item, index) => (
              <p key={item.id || index}>
                {typeof item === 'string'
                  ? item
                  : item.commentary_text ||
                    item.commentary ||
                    item.text ||
                    JSON.stringify(item)}
              </p>
            ))
          ) : (
            <p>Waiting for AI commentary...</p>
          )}
        </section>

        <section className="content-card" id="predictions">
          <h2>Match Predictions</h2>
          <p>Predict the runs scored in the next over.</p>

          {user ? (
            <form onSubmit={submitPrediction} className="feature-form">
              <label htmlFor="prediction">Choose your prediction:</label>

              <select
                id="prediction"
                value={bucket}
                onChange={event => setBucket(event.target.value)}
              >
                <option value="0-5">0–5 runs</option>
                <option value="6-10">6–10 runs</option>
                <option value="11-15">11–15 runs</option>
                <option value="16+">16+ runs</option>
              </select>

              <button type="submit" disabled={busy}>
                Submit Prediction
              </button>
            </form>
          ) : (
            <p>Please log in to submit your prediction.</p>
          )}
        </section>

        <section className="content-card" id="leaderboard">
          <h2>🏆 Leaderboard</h2>

          {leaderboard.length > 0 ? (
            leaderboard.map((player, index) => (
              <div className="leaderboard-row" key={player.id || index}>
                <span>
                  {index + 1}. {player.name}
                </span>
                <strong>{player.points || 0} points</strong>
              </div>
            ))
          ) : (
            <p>No predictions on the leaderboard yet.</p>
          )}
        </section>

        <section className="content-card" id="chat">
          <h2>💬 Fan Chat</h2>

          <div className="chat-messages">
            {messages.length > 0 ? (
              messages.map((item, index) => (
                <p key={item.id || index}>
                  <strong>{item.name || 'Fan'}:</strong> {item.message}
                </p>
              ))
            ) : (
              <p>No messages yet. Start the conversation!</p>
            )}
          </div>

          {user ? (
            <form onSubmit={sendMessage} className="feature-form">
              <input
                type="text"
                value={chatMessage}
                onChange={event => setChatMessage(event.target.value)}
                placeholder="Write a message..."
                maxLength={500}
              />

              <button type="submit" disabled={busy || !chatMessage.trim()}>
                Send Message
              </button>
            </form>
          ) : (
            <p>Log in to chat with other cricket fans.</p>
          )}
        </section>

        <section className="content-card" id="ask-match">
          <h2>🤖 Ask the Match</h2>

          <p>Ask AI anything about the current cricket match.</p>

          <form onSubmit={handleAskMatch} className="feature-form">
            <input
              type="text"
              value={askQuestion}
              onChange={event => setAskQuestion(event.target.value)}
              placeholder="Example: What is the current match score?"
              maxLength={500}
              required
            />

            <button type="submit" disabled={busy || !askQuestion.trim()}>
              Ask AI
            </button>
          </form>

          {askAnswer && (
            <div className="match-message">
              <strong>AI Answer:</strong>
              <p>{askAnswer}</p>
            </div>
          )}
        </section>

        <section className="content-card" id="account">
          <h2>👤 Account</h2>

          {user ? (
            <div>
              <p>Welcome, {user.name}!</p>
              <p>{user.email}</p>
              <button type="button" onClick={logout}>
                Logout
              </button>
            </div>
          ) : (
            <>
              <div className="auth-switch">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                >
                  Login
                </button>

                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleAuth} className="feature-form">
                {authMode === 'register' && (
                  <input
                    type="text"
                    value={name}
                    onChange={event => setName(event.target.value)}
                    placeholder="Your name"
                    required
                  />
                )}

                <input
                  type="email"
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="Email address"
                  required
                />

                <input
                  type="password"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  placeholder="Password (minimum 8 characters)"
                  minLength={8}
                  required
                />

                <button type="submit" disabled={busy}>
                  {busy
                    ? 'Please wait...'
                    : authMode === 'register'
                      ? 'Create Account'
                      : 'Login'}
                </button>
              </form>
            </>
          )}
        </section>
      </main>

      <footer>
        <p>© 2026 Krikbuzz Live | Powered by AI</p>
      </footer>
    </div>
  )
}

export default App