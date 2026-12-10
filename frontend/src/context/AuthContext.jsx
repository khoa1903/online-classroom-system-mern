import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import api, { TOKEN_STORAGE_KEY } from '../services/api';

const AuthContext = createContext(null);

const initialState = {
  user: null,
  token: localStorage.getItem(TOKEN_STORAGE_KEY) || null,
  loading: true,
};

function authReducer(state, action) {
  switch (action.type) {
    case 'AUTH_LOADED':
      return {
        ...state,
        user: action.payload.user,
        loading: false,
      };
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        loading: false,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: action.payload,
      };
    case 'LOGOUT':
      return {
        user: null,
        token: null,
        loading: false,
      };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const loadCurrentUser = useCallback(async () => {
    const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!savedToken) {
      dispatch({ type: 'LOGOUT' });
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      dispatch({ type: 'AUTH_LOADED', payload: { user: data.user } });
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    dispatch({
      type: 'LOGIN_SUCCESS',
      payload: { user: data.user, token: data.token },
    });
    return data.user;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
    dispatch({
      type: 'LOGIN_SUCCESS',
      payload: { user: data.user, token: data.token },
    });
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    dispatch({ type: 'LOGOUT' });
  };

  const updateUser = (updatedUser) => {
    dispatch({ type: 'UPDATE_USER', payload: updatedUser });
  };

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        token: state.token,
        loading: state.loading,
        isAuthenticated: Boolean(state.user),
        login,
        register,
        logout,
        updateUser,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
