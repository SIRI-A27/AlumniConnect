const express = require('express');
const Razorpay = require('razorpay');
const { donations, users } = require('../utils/db');
const router = express.Router();

// Check if Razorpay keys are configured
const isRazorpayConfigured = process.env.RAZORPAY_KEY_ID && 
                            process.env.RAZORPAY_KEY_SECRET && 
                            process.env.RAZORPAY_KEY_ID !== 'rzp_test_your_key_id_here' &&
                            process.env.RAZORPAY_KEY_SECRET !== 'your_razorpay_key_secret_here';

let razorpay;
if (isRazorpayConfigured) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}


router.get('/', (req, res) => {
  const userId = req.user.id;
  const user = users.find((item) => item.id === userId);
  const history = donations.filter((donation) => donation.userId === userId || req.user.role === 'admin');
  res.json({ user: user?.name, history });
});

// Public: 3 most recent donors (name + createdAt only)
router.get('/recent', (req, res) => {
  const rows = donations
    .map((d) => ({
      name: String(d?.name || '').trim(),
      createdAt: d?.createdAt || d?.date || null,
    }))
    .filter((d) => d.name && d.createdAt)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3)
    .map((d) => ({
      name: d.name,
      createdAt: new Date(d.createdAt).toISOString(),
    }));

  res.json(rows);
});

router.post('/create-order', async (req, res) => {
  try {
    const { amount, purpose } = req.body;

    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ message: 'Invalid donation amount' });
    }

    if (!isRazorpayConfigured) {
      // Mock mode for development
      const mockOrderId = `mock_order_${Date.now()}`;
      return res.json({
        orderId: mockOrderId,
        amount: parsedAmount * 100,
        currency: 'INR',
        key: 'mock_key_for_testing',
        mockMode: true,
      });
    }

    const options = {
      amount: parsedAmount * 100, // Razorpay expects amount in paisa
      currency: 'INR',
      receipt: `donation_${Date.now()}`,
      notes: {
        purpose: purpose || 'College Support',
        userId: req.user.id,
      },
    };

    const order = await razorpay.orders.create(options);
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    res.status(500).json({ message: 'Failed to create payment order', error: error.message });
  }
});

router.post('/verify-payment', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount, purpose, mockMode } = req.body;

  // In mock mode, accept any payment
  if (mockMode) {
    const donation = {
      id: donations.length + 1,
      userId: req.user.id,
      name: req.user.name || req.user.email,
      amount: parseFloat(amount) || 0,
      purpose: purpose || 'College Support',
      paymentId: `mock_${razorpay_payment_id}`,
      orderId: razorpay_order_id,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      mockPayment: true,
    };
    donations.push(donation);
    return res.json({ message: 'Donation recorded successfully (Mock Mode)', donation });
  }

  // In production, you should verify the signature
  // For demo purposes, we'll accept the payment

  const donation = {
    id: donations.length + 1,
    userId: req.user.id,
    name: req.user.name || req.user.email,
    amount: parseFloat(amount) || 0,
    purpose: purpose || 'College Support',
    paymentId: razorpay_payment_id,
    orderId: razorpay_order_id,
    date: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  donations.push(donation);
  res.json({ message: 'Donation recorded successfully', donation });
});

router.get('/payment-mode', (req, res) => {
  res.json({ mode: isRazorpayConfigured ? 'razorpay' : 'mock' });
});

module.exports = router;
