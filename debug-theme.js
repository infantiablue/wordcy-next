// Debug script to check theme functionality
console.log('=== Theme Debug Info ===');
console.log('HTML classes:', document.documentElement.className);
console.log('LocalStorage theme:', localStorage.getItem('wordcy-theme'));

// Check if CSS custom properties are working
const computedStyle = getComputedStyle(document.documentElement);
console.log('CSS Custom Properties:');
console.log('--background:', computedStyle.getPropertyValue('--background'));
console.log('--foreground:', computedStyle.getPropertyValue('--foreground'));

// Test theme toggle
function testToggle() {
  console.log('Before toggle:', document.documentElement.className);
  document.documentElement.classList.toggle('dark');
  console.log('After toggle:', document.documentElement.className);
  
  // Check computed styles after toggle
  const newStyle = getComputedStyle(document.documentElement);
  console.log('New --background:', newStyle.getPropertyValue('--background'));
  console.log('New --foreground:', newStyle.getPropertyValue('--foreground'));
}

console.log('Run testToggle() to test theme switching');
window.testToggle = testToggle;