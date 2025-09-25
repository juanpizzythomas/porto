# Rouge Secret Frontend

A modern React application for the Rouge Secret social platform, built with component-based architecture and React best practices.

## 🚀 Features

- **Authentication System** - JWT-based login/registration with email verification
- **Social Feed** - Post creation, reactions, comments, and media sharing
- **Live Streaming** - Real-time video streaming capabilities
- **Chat System** - Group chats and video calls
- **Store Front** - Digital marketplace with coin system
- **Responsive Design** - Mobile-first approach with modern UI/UX
- **Component-Based Architecture** - Reusable, maintainable components

## 🛠 Tech Stack

- **React 18** - Latest React with hooks and modern patterns
- **React Router v6** - Client-side routing
- **Axios** - HTTP client for API communication
- **React Icons** - Icon library
- **React Toastify** - Toast notifications
- **React Select** - Enhanced select components
- **Tailwind CSS** - Utility-first CSS framework
- **Context API** - State management

## 📁 Project Structure

```
src/
├── components/
│   ├── common/           # Reusable UI components
│   │   ├── Button.jsx
│   │   ├── Input.jsx
│   │   ├── Card.jsx
│   │   ├── Loading.jsx
│   │   └── index.js
│   ├── Auth/            # Authentication components
│   │   ├── LoginSignUp.jsx
│   │   ├── LoginSignUpRefactored.jsx
│   │   ├── EmailVerification.jsx
│   │   └── ForgotPass.jsx
│   ├── Feed/            # Social feed components
│   │   ├── Feed.jsx
│   │   ├── PostCard.jsx
│   │   ├── CreatePost.jsx
│   │   └── Profile.jsx
│   ├── Layout/          # Layout components
│   │   ├── Home.jsx
│   │   ├── Sidebar.jsx
│   │   ├── Topbar.jsx
│   │   └── RightSidebar.jsx
│   ├── Chat/            # Chat components
│   ├── Groups/          # Group management
│   ├── Storefront/      # Store components
│   └── Story/           # Story components
├── context/             # React Context providers
│   └── AuthContext.js
├── services/            # API services
│   └── api.js
├── assets/              # Static assets
├── App.js              # Main application component
└── index.js            # Application entry point
```

## 🔧 Best Practices Implemented

### 1. Component-Based Architecture

- **Reusable Components**: Common UI components (Button, Input, Card, Loading) that can be used throughout the application
- **Single Responsibility**: Each component has a single, well-defined purpose
- **Composition over Inheritance**: Using component composition for flexible layouts

### 2. State Management

- **Context API**: Global state management for authentication and user data
- **Local State**: Component-specific state using React hooks
- **Proper State Updates**: Immutable state updates with proper error handling

### 3. API Layer

- **Centralized API Service**: All API calls are centralized in `services/api.js`
- **Axios Interceptors**: Automatic token management and error handling
- **Error Handling**: Consistent error handling across all API calls

### 4. Routing

- **Protected Routes**: Authentication-based route protection
- **Nested Routes**: Proper route nesting for complex layouts
- **Route Guards**: Automatic redirection for unauthenticated users

### 5. Code Organization

- **Feature-Based Structure**: Components organized by feature/domain
- **Clear Separation of Concerns**: UI, business logic, and API calls are separated
- **Consistent Naming**: Clear, descriptive component and file names

### 6. Performance Optimization

- **Lazy Loading**: Components loaded on demand
- **Memoization**: React.memo for expensive components
- **Proper Dependencies**: Optimized useEffect dependencies

### 7. Error Handling

- **Global Error Boundary**: Catches and handles unexpected errors
- **User-Friendly Messages**: Clear error messages for users
- **Graceful Degradation**: App continues to work even when some features fail

### 8. Accessibility

- **Semantic HTML**: Proper HTML structure and semantics
- **ARIA Labels**: Screen reader support
- **Keyboard Navigation**: Full keyboard accessibility
- **Focus Management**: Proper focus handling

## 🚀 Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd RougeSecret-Frontend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Start the development server:
```bash
npm start
```

The application will be available at `http://localhost:3000`

### Building for Production

```bash
npm run build
```

## 🔗 Backend Integration

This frontend is designed to work with the Rouge Secret Django backend. The API endpoints are configured in `src/components/theme.js`:

- **Development**: `http://127.0.0.1:8001`
- **Production**: `http://15.236.144.138:8000`

## 📱 Responsive Design

The application is built with a mobile-first approach and includes:

- **Breakpoints**: xs, sm, md, lg, xl
- **Flexible Layouts**: CSS Grid and Flexbox
- **Touch-Friendly**: Optimized for touch interactions
- **Progressive Enhancement**: Works on all device sizes

## 🎨 Design System

### Color Palette

- **Primary**: `#667eea` (Purple gradient)
- **Secondary**: `#6b7280` (Gray)
- **Success**: `#10b981` (Green)
- **Danger**: `#ef4444` (Red)
- **Warning**: `#f59e0b` (Orange)

### Typography

- **Font Family**: System fonts with fallbacks
- **Font Sizes**: 12px, 14px, 16px, 18px, 24px, 32px
- **Font Weights**: 400, 500, 600, 700

### Spacing

- **Base Unit**: 4px
- **Spacing Scale**: 4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px

## 🔒 Security

- **JWT Authentication**: Secure token-based authentication
- **HTTPS Only**: All API calls use HTTPS
- **Input Validation**: Client-side and server-side validation
- **XSS Protection**: Proper data sanitization
- **CSRF Protection**: Built-in CSRF protection

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run tests in watch mode
npm test -- --watch
```

## 📦 Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm eject` - Eject from Create React App

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Contact the development team
- Check the API documentation

## 🔄 Changelog

### v1.0.0 (Current)
- Initial release with component-based architecture
- Authentication system with JWT
- Social feed with posts, reactions, and comments
- Responsive design implementation
- API service layer
- Context-based state management

---

**Built with ❤️ by the Rouge Secret Team** 