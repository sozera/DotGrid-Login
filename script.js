// Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Elements
const loadingOverlay = document.getElementById('loadingOverlay');

// Configuration
const config = {
    dotRadius: 2.0,
    connectionDistance: 130,
    baseSpeed: 0.5,
    colorPalette: ['#ff8a00', '#e52e71', '#22c1c3', '#fdbb2d'],
    currentColor: '#ff8a00',
    mouseRadius: 150,
    backgroundColor: '#0f0c29',
    maxConnectionsPerDot: 5,
    powerSavingMode: false
};

// Mouse position
const mouse = {
    x: undefined,
    y: undefined
};

// Dots array
let dots = [];

// Animation control
let animationPaused = false;
let animationFrameId = null;
let lastFrameTime = 0;
const targetFPS = 30;

// Dot class
class Dot {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * config.baseSpeed;
        this.vy = (Math.random() - 0.5) * config.baseSpeed;
        this.originalRadius = config.dotRadius;
        this.radius = this.originalRadius;
        this.color = config.currentColor;
        this.oscillation = Math.random() * Math.PI * 2;
        this.oscillationSpeed = 0.01 + Math.random() * 0.02;
        this.amplitude = 0.3 + Math.random() * 1.0;
    }
    
    update() {
        // Boundary check with bounce
        if (this.x <= 0 || this.x >= canvas.width) this.vx = -this.vx;
        if (this.y <= 0 || this.y >= canvas.height) this.vy = -this.vy;
        
        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;
        
        // Add oscillation
        this.oscillation += this.oscillationSpeed;
        this.x += Math.sin(this.oscillation) * this.amplitude;
        this.y += Math.cos(this.oscillation) * this.amplitude;
        
        // Mouse interaction
        if (mouse.x && mouse.y) {
            const dx = mouse.x - this.x;
            const dy = mouse.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < config.mouseRadius) {
                // Move away from mouse
                const force = (config.mouseRadius - distance) / config.mouseRadius;
                this.x -= dx * force * 0.1;
                this.y -= dy * force * 0.1;
                
                // Increase size when near mouse
                this.radius = this.originalRadius + (1 - distance / config.mouseRadius) * 4;
                
                // Change color when near mouse
                this.color = '#ffffff';
            } else {
                this.radius = this.originalRadius;
                this.color = config.currentColor;
            }
        }
    }
    
    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        
        // Create gradient for dot
        const gradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, this.radius
        );
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(1, this.color);
        
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.closePath();
    }
}

// Create dots
function createDots() {
    dots = [];
    const dotCount = config.powerSavingMode ? 0 : 60; // Zero dots in power saving mode
    
    for (let i = 0; i < dotCount; i++) {
        dots.push(new Dot());
    }
}

// Draw connections between dots
function drawConnections() {
    if (config.powerSavingMode) return; // Skip in power saving mode
    
    for (let i = 0; i < dots.length; i++) {
        let connections = 0;
        
        for (let j = i + 1; j < dots.length && connections < config.maxConnectionsPerDot; j++) {
            const dx = dots[i].x - dots[j].x;
            const dy = dots[i].y - dots[j].y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < config.connectionDistance) {
                const alpha = 1 - distance / config.connectionDistance;
                ctx.beginPath();
                
                // Create gradient for connection line
                const gradient = ctx.createLinearGradient(
                    dots[i].x, dots[i].y, 
                    dots[j].x, dots[j].y
                );
                gradient.addColorStop(0, dots[i].color);
                gradient.addColorStop(1, dots[j].color);
                
                ctx.strokeStyle = gradient;
                ctx.globalAlpha = alpha * 0.6;
                ctx.lineWidth = 0.7;
                ctx.moveTo(dots[i].x, dots[i].y);
                ctx.lineTo(dots[j].x, dots[j].y);
                ctx.stroke();
                ctx.closePath();
                
                connections++;
            }
        }
    }
    ctx.globalAlpha = 1;
}

// Draw background
function drawBackground() {
    if (config.powerSavingMode) {
        // Solid background in power saving mode
        ctx.fillStyle = config.backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return;
    }
    
    // Gradient background in normal mode
    const gradient = ctx.createRadialGradient(
        canvas.width/2, canvas.height/2, 0,
        canvas.width/2, canvas.height/2, Math.max(canvas.width, canvas.height)/2
    );
    gradient.addColorStop(0, '#0f0c29');
    gradient.addColorStop(1, '#302b63');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Animation loop
function animate(timestamp) {
    if (animationPaused || config.powerSavingMode) return;
    
    // Control frame rate
    const delta = timestamp - lastFrameTime;
    if (delta < 1000 / targetFPS) {
        animationFrameId = requestAnimationFrame(animate);
        return;
    }
    lastFrameTime = timestamp;
    
    drawBackground();
    
    for (let i = 0; i < dots.length; i++) {
        dots[i].update();
        dots[i].draw();
    }
    
    drawConnections();
    
    animationFrameId = requestAnimationFrame(animate);
}

// Event listeners
window.addEventListener('mousemove', function(e) {
    mouse.x = e.x;
    mouse.y = e.y;
});

window.addEventListener('mouseout', function() {
    mouse.x = undefined;
    mouse.y = undefined;
});

// Handle window resize
window.addEventListener('resize', function() {
    // Update canvas size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    // Recreate dots
    createDots();
    
    // Redraw immediately
    if (config.powerSavingMode) {
        drawBackground();
    }
});

// Color button
document.getElementById('colorBtn').addEventListener('click', function() {
    if (config.powerSavingMode) return;
    
    const randomColor = config.colorPalette[Math.floor(Math.random() * config.colorPalette.length)];
    config.currentColor = randomColor;
});

// Power saving mode button
document.getElementById('powerBtn').addEventListener('click', function() {
    config.powerSavingMode = !config.powerSavingMode;
    const btn = document.getElementById('powerBtn');
    
    if (config.powerSavingMode) {
        btn.style.background = 'rgba(34, 193, 195, 0.5)';
        btn.innerHTML = '<i class="fas fa-leaf"></i>';
        stopAnimation();
    } else {
        btn.style.background = 'rgba(255, 255, 255, 0.1)';
        btn.innerHTML = '<i class="fas fa-power-off"></i>';
        startAnimation();
    }
    
    createDots();
    
    // Force redraw immediately
    drawBackground();
});

// Stop animation completely
function stopAnimation() {
    animationPaused = true;
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    createDots();
    drawBackground();
}

// Start animation
function startAnimation() {
    animationPaused = false;
    lastFrameTime = 0;
    createDots();
    if (!animationFrameId) {
        animationFrameId = requestAnimationFrame(animate);
    }
}

// Form submission
document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    // Simple validation
    if(username && password) {
        // Show loading effect
        const loginBtn = document.querySelector('.login-btn');
        const originalHTML = loginBtn.innerHTML;
        loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';
        loginBtn.disabled = true;
        
        // Simulate login process
        setTimeout(() => {
            loginBtn.innerHTML = '<i class="fas fa-check"></i> Success! Redirecting...';
            loginBtn.style.background = 'linear-gradient(45deg, #22c1c3, #0f9d58)';
            
            // Reset after delay
            setTimeout(() => {
                loginBtn.innerHTML = originalHTML;
                loginBtn.disabled = false;
                loginBtn.style.background = 'linear-gradient(45deg, #ff8a00, #e52e71)';
                
                // Show welcome message
                alert(`Welcome back, ${username}! You've successfully logged in.`);
            }, 2000);
        }, 1500);
    }
});

// Hide loading overlay after page load
window.addEventListener('load', function() {
    setTimeout(() => {
        loadingOverlay.style.opacity = '0';
        setTimeout(() => {
            loadingOverlay.style.display = 'none';
        }, 500);
    }, 1000);
    
    // Start animation
    createDots();
    animate();
});

// Pause animation when tab is not visible
document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
        animationPaused = true;
    } else {
        animationPaused = false;
        lastFrameTime = 0;
        if (!animationFrameId && !config.powerSavingMode) {
            animationFrameId = requestAnimationFrame(animate);
        }
    }
});