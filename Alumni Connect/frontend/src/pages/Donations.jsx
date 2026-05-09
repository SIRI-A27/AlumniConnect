import { useEffect, useState } from 'react';

export default function Donations() {
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('Support campus programs');
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('');
  const [paymentMode, setPaymentMode] = useState('checking...');
  const [isLoadingOrder, setIsLoadingOrder] = useState(false);
  const [isRazorpayReady, setIsRazorpayReady] = useState(false);

  const role = localStorage.getItem('alumni_connect_user_role');
  const isAlumni = role === 'alumni';

  const loadHistory = () => {
    fetch('http://localhost:5000/api/donations', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then((res) => res.json())
      .then((data) => setHistory(data.history || []))
      .catch(console.error);
  };

  useEffect(() => {
    loadHistory();
    fetch('http://localhost:5000/api/donations/payment-mode', {
      headers: { Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}` },
    })
      .then((res) => res.json())
      .then((data) => setPaymentMode(data.mode))
      .catch(() => setPaymentMode('unknown'));
  }, []);

  useEffect(() => {
    if (window.Razorpay) {
      setIsRazorpayReady(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => setIsRazorpayReady(true);
    script.onerror = () => setMessage('Unable to load Razorpay checkout. Please refresh and try again.');
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        document.body.removeChild(script);
      }
    };
  }, []);

  const handleDonate = async (event) => {
    event.preventDefault();
    setMessage('');

    if (!isAlumni) {
      setMessage('Only alumni can donate.');
      return;
    }

    const donationAmount = parseFloat(amount);
    if (!amount || isNaN(donationAmount) || donationAmount <= 0) {
      setMessage('Please enter a valid donation amount.');
      return;
    }

    if (!window.Razorpay || !isRazorpayReady) {
      setMessage('Payment gateway is not ready. Please refresh the page.');
      return;
    }

    setIsLoadingOrder(true);

    try {
      const orderResponse = await fetch('http://localhost:5000/api/donations/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
        },
        body: JSON.stringify({ amount: donationAmount.toString(), purpose }),
      });

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json();
        const errorMessage = errorData.error || errorData.message || 'Failed to create payment order';
        throw new Error(errorMessage);
      }

      const orderData = await orderResponse.json();

      if (orderData.mockMode) {
        setMessage('🔄 Processing payment... (Mock Mode)');
        setTimeout(async () => {
          try {
            const verifyResponse = await fetch('http://localhost:5000/api/donations/verify-payment', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
              },
              body: JSON.stringify({
                razorpay_order_id: orderData.orderId,
                razorpay_payment_id: `mock_payment_${Date.now()}`,
                razorpay_signature: 'mock_signature',
                amount,
                purpose,
                mockMode: true,
              }),
            });

            if (verifyResponse.ok) {
              setMessage('🎉 Donation successful! Thank you for your contribution. (Mock Payment)');
              setAmount('');
              loadHistory();
            } else {
              setMessage('Payment verification failed. Please try again.');
            }
          } catch {
            setMessage('Error processing payment. Please try again.');
          } finally {
            setIsLoadingOrder(false);
          }
        }, 1500);
        return;
      }

      const options = {
        key: orderData.key,
        amount: orderData.amount,
        currency: orderData.currency,
        order_id: orderData.orderId,
        name: 'Alumni Donation',
        description: `Support alumni initiatives`,
        handler: async (response) => {
          setMessage('🔄 Verifying payment...');
          try {
            const verifyResponse = await fetch('http://localhost:5000/api/donations/verify-payment', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${localStorage.getItem('alumni_connect_token')}`,
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                amount,
                purpose,
              }),
            });

            if (verifyResponse.ok) {
              setMessage('🎉 Donation successful! Thank you for your contribution.');
              setAmount('');
              loadHistory();
            } else {
              setMessage('Payment verification failed. Please contact support.');
            }
          } catch {
            setMessage('Error verifying payment. Please contact support.');
          } finally {
            setIsLoadingOrder(false);
          }
        },
        modal: {
          ondismiss: function() {
            setMessage('Payment cancelled by user.');
            setIsLoadingOrder(false);
          },
        },
        prefill: {
          name: localStorage.getItem('alumni_connect_user_name') || '',
          email: localStorage.getItem('alumni_connect_user_email') || '',
        },
        theme: {
          color: '#0f172a',
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      setMessage(error.message || 'Failed to initiate payment');
      setIsLoadingOrder(false);
    }
  };

  return (
    <div className="page-container">
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e40af 100%)',
          color: '#f8fafc',
          border: 'none',
          padding: '32px 28px',
          marginBottom: 24,
          boxShadow: '0 24px 64px rgba(15, 23, 42, 0.25)',
        }}
      >
        <p className="muted" style={{ color: 'rgba(248,250,252,0.72)', marginBottom: 10 }}>Secure Donation</p>
        <h1 style={{ margin: 0, fontSize: '2.6rem' }}>Support Alumni Initiatives</h1>
        <p style={{ color: 'rgba(248,250,252,0.78)', maxWidth: 620, marginTop: 16, lineHeight: 1.75 }}>
          Donate securely through Razorpay test mode. Enter an amount and complete payment with the Razorpay checkout popup.
          Only alumni can make donations.
        </p>
      </div>

      <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'minmax(320px, 1fr) 1fr' }}>
        <div className="card" style={{ padding: 28, border: '1px solid var(--border)' }}>
          <h2>Donate Now</h2>
          <p className="muted" style={{ marginTop: 8, marginBottom: 24 }}>
            Enter the donation amount in rupees. The payment will be processed using Razorpay Checkout in INR.
          </p>

          <form onSubmit={handleDonate}>
            <label htmlFor="amount">Donation Amount</label>
            <input
              id="amount"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              disabled={!isAlumni}
            />

            <label htmlFor="purpose">Purpose</label>
            <input
              id="purpose"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              disabled={!isAlumni}
            />

            {!isAlumni && (
              <div className="message-error" style={{ marginTop: 16 }}>
                Only alumni can donate. If you are an alumni, please log in with an alumni account.
              </div>
            )}

            {message && (
              <p className={message.toLowerCase().includes('successful') ? 'message-info' : 'message-error'} style={{ marginTop: 16 }}>
                {message}
              </p>
            )}

            <button
              className="button"
              type="submit"
              disabled={!isAlumni || isLoadingOrder || !isRazorpayReady}
              style={{ width: '100%', marginTop: 24, background: '#1e3a8a', borderColor: '#1e3a8a' }}
            >
              {isLoadingOrder ? 'Processing donation...' : 'Donate Now'}
            </button>
          </form>

          <div style={{ marginTop: 20, fontSize: '0.92rem', color: 'var(--muted)' }}>
            <p style={{ margin: '0 0 8px' }}>Payment Mode: {paymentMode === 'razorpay' ? 'Razorpay (Test Mode)' : paymentMode === 'mock' ? 'Mock Mode' : 'Checking...'}</p>
            <p style={{ margin: 0 }}>Amount is sent as paise to Razorpay on checkout.</p>
          </div>
        </div>

        <div className="card" style={{ padding: 28, border: '1px solid var(--border)' }}>
          <h2>Donation History</h2>
          <p className="muted" style={{ marginTop: 8, marginBottom: 18 }}>
            View completed donations that have been recorded for your account.
          </p>

          {history.length === 0 ? (
            <div className="card" style={{ padding: 18, background: 'var(--surface-soft)' }}>
              <p style={{ margin: 0 }}>No donations recorded yet.</p>
            </div>
          ) : (
            <div className="list-stack">
              {history.map((item) => (
                <div key={item.id} className="list-item" style={{ padding: '16px 18px', borderRadius: 18, border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                    <div>
                      <strong>{item.purpose}</strong>
                      <p className="muted" style={{ margin: '6px 0 0' }}>₹{item.amount}</p>
                    </div>
                    <span className="muted" style={{ whiteSpace: 'nowrap' }}>{new Date(item.date).toLocaleDateString()}</span>
                  </div>
                  {item.paymentId && (
                    <p className="muted" style={{ margin: '10px 0 0', fontSize: '0.88rem' }}>Payment ID: {item.paymentId}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
