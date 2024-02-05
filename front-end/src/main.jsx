import React from 'react'
import axios from 'axios';
import ReactDOM from 'react-dom/client';
import App from './App.jsx'
import './index.css'
import { StateContext } from './context/StateContext.jsx';

// Required by the API's CSRF protection on every state-changing request
axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';

ReactDOM.createRoot(document.getElementById('root')).render(
  <StateContext>
      <App />
  </StateContext>
);

