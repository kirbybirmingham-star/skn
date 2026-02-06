try {
  console.log('Attempting to import cart-routes...');
  const { default: cart } = await import('./server/cart-routes.js');
  console.log('✅ Successfully imported cart-routes');
  console.log('Router type:', typeof cart);
  console.log('Router methods:', Object.getOwnPropertyNames(cart.__proto__));
} catch (err) {
  console.error('❌ Failed to import cart-routes');
  console.error('Error:', err.message);
  console.error('Full error:', err);
}
