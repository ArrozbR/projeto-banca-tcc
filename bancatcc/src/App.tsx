import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthProvider'
import { AppRouters } from './routes'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRouters />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
