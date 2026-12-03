import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Chatbot from './Chatbot.jsx'
import Login from './Auth/Login.jsx'
import OAuthCallback from './Auth/OAuthCallback.jsx'
import OtpVerification from './Auth/OtpVerification.jsx'
import Register from './Auth/Register.jsx'
import ForgotPassword from './Auth/ForgotPassword.jsx'
import ResetPassword from './Auth/ResetPassword.jsx'
import AdminDashboard from './pages/Admin/MarketplaceDashboard.jsx'
import SellerDashboard from './pages/Seller/MarketplaceDashboard.jsx'
import ProtectedRoute from './component/ProtectedRoute.jsx'
import StoreLayout from './component/StoreLayout.jsx'
import { StoreProvider } from './component/StoreContext.jsx'
import Home from './pages/Home/Home.jsx'
import About from './pages/Home/About.jsx'
import Contact from './pages/Home/Contact.jsx'
import Products from './pages/Products/Products.jsx'
import ProductDetails from './pages/Products/ProductDetails.jsx'
import Search from './pages/Products/Search.jsx'
import Categories from './pages/Products/Categories.jsx'
import Wishlist from './pages/Products/Wishlist.jsx'
import Cart from './pages/Cart/Cart.jsx'
import Checkout from './pages/Cart/Checkout.jsx'
import MyOrders from './pages/Orders/MyOrders.jsx'
import OrderDetails from './pages/Orders/OrderDetails.jsx'
import TrackOrder from './pages/Orders/TrackOrder.jsx'
import Invoice from './pages/Orders/Invoice.jsx'
import Profile from './pages/Account/Profile.jsx'
import EditProfile from './pages/Account/EditProfile.jsx'
import Addresses from './pages/Account/Addresses.jsx'
import ChangePassword from './pages/Account/ChangePassword.jsx'
import AddReview from './pages/Reviews/AddReview.jsx'
import './App.css'

function PublicLandingRoute({ children }) {
  const token = localStorage.getItem('jwt_token') || sessionStorage.getItem('jwt_token') || localStorage.getItem('token')
  const user = localStorage.getItem('user_data') || sessionStorage.getItem('user_data') || localStorage.getItem('carebox_user')
  return token && user ? <Navigate to="/home" replace /> : children
}

function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          <Route element={<StoreLayout />}>
            <Route path="/" element={<PublicLandingRoute><Home /></PublicLandingRoute>} />
          </Route>
          <Route element={<ProtectedRoute><StoreLayout /></ProtectedRoute>}>
            <Route path="/home" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:productId" element={<ProductDetails />} />
            <Route path="/search" element={<Search />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders" element={<MyOrders />} />
            <Route path="/orders/:orderId" element={<OrderDetails />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/invoice" element={<Invoice />} />
            <Route path="/account" element={<Profile />} />
            <Route path="/account/edit" element={<EditProfile />} />
            <Route path="/account/addresses" element={<Addresses />} />
            <Route path="/account/password" element={<ChangePassword />} />
            <Route path="/reviews/new" element={<AddReview />} />
          </Route>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/otp-verification" element={<OtpVerification />} />
          <Route path="/oauth/callback" element={<OAuthCallback />} />
          <Route path="/assistant" element={<ProtectedRoute><Chatbot /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/seller" element={<ProtectedRoute allowedRoles={['seller']}><SellerDashboard /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </StoreProvider>
    </BrowserRouter>
  )
}

export default App
