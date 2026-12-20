// DOM Elements
const analyzeButton = document.getElementById('analyze-button');
const voiceInputButton = document.getElementById('voice-input-button');
const uploadModal = document.getElementById('upload-modal');
const loginModal = document.getElementById('login-modal');
const closeModalButtons = document.querySelectorAll('.close-modal');
const uploadArea = document.getElementById('upload-area');
const fileUpload = document.getElementById('file-upload');
const submitUploadButton = document.getElementById('submit-upload');
const chatMessages = document.getElementById('chat-messages');
const loginButton = document.querySelector('.login-button');
const newChatButton = document.querySelector('.new-chat-button');
const savedChats = document.querySelectorAll('.saved-chat');

// Speech Synthesis Setup
const speechSynthesis = window.speechSynthesis;
let baburaoVoice = null;

// Initialize speech synthesis voices
function initSpeechSynthesis() {
    // Wait for voices to be loaded
    speechSynthesis.onvoiceschanged = () => {
        const voices = speechSynthesis.getVoices();
        // Try to find a Hindi voice for Baburao
        baburaoVoice = voices.find(voice => voice.lang.includes('hi-IN')) || 
                       voices.find(voice => voice.lang.includes('en-IN')) || 
                       voices[0]; // Fallback to first available voice
    };
    
    // Initial call to get voices
    speechSynthesis.getVoices();
}

// Function to make Baburao speak
function speakMessage(text) {
    if (speechSynthesis && baburaoVoice) {
        // Cancel any ongoing speech
        speechSynthesis.cancel();
        
        // Create a new utterance
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.voice = baburaoVoice;
        utterance.rate = 0.9; // Slightly slower for clarity
        utterance.pitch = 1;
        
        // Speak the message
        speechSynthesis.speak(utterance);
    }
}

// Function to add a message to the chat
function addMessage(text, isUser = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = isUser ? 'message user-message' : 'message avatar-message';
    
    let messageHTML = '';
    
    if (isUser) {
        messageHTML = `
            <div class="message-content">
                <p>${text}</p>
            </div>
            <div class="message-avatar">
                <i class="fas fa-user"></i>
            </div>
        `;
    } else {
        messageHTML = `
            <div class="message-avatar">
                <img src="Screenshot_2025-03-03_152407[1].png" alt="Baburao">
            </div>
            <div class="message-content">
                <p>${text}</p>
            </div>
        `;
        
        // Make Baburao speak the message
        speakMessage(text);
    }
    
    messageDiv.innerHTML = messageHTML;
    chatMessages.appendChild(messageDiv);
    
    // Scroll to the bottom of the chat
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Function to handle file upload
function handleFileUpload(file) {
    if (!file) return;
    
    // Close the upload modal
    uploadModal.style.display = 'none';
    
    // Add user message about uploading
    addMessage(`I've uploaded my soil report: ${file.name}`, true);
    
    // Simulate processing time
    setTimeout(() => {
        // Add Baburao's response
        addMessage("Thank you for uploading your soil report. I'm analyzing it now...");
        
        // Simulate analysis completion
        setTimeout(() => {
            addMessage("I've analyzed your soil report. Now I need some additional information to provide you with the best recommendations.");
            
            // Ask follow-up questions
            setTimeout(() => {
                addMessage("Which crops are you planning to grow this season?");
            }, 2000);
        }, 3000);
    }, 1500);
}

// Function to handle voice input
function handleVoiceInput() {
    // Check if browser supports speech recognition
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        addMessage("Sorry, your browser doesn't support voice recognition. Please type your response instead.");
        return;
    }
    
    // Create speech recognition object
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    // Set properties
    recognition.lang = 'en-IN'; // Set to Indian English
    recognition.continuous = false;
    recognition.interimResults = false;
    
    // Add visual feedback that we're listening
    voiceInputButton.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>';
    voiceInputButton.classList.add('listening');
    
    // Start listening
    recognition.start();
    
    // Handle results
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        addMessage(transcript, true);
        
        // Process the user's voice input
        processUserInput(transcript);
    };
    
    // Handle end of speech
    recognition.onend = () => {
        // Reset button
        voiceInputButton.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceInputButton.classList.remove('listening');
    };
    
    // Handle errors
    recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        voiceInputButton.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceInputButton.classList.remove('listening');
        
        addMessage("Sorry, I couldn't hear you clearly. Please try again or type your response.");
    };
}

// Function to process user input (text or voice)
function processUserInput(text) {
    // Simple keyword-based responses
    const lowerText = text.toLowerCase();
    
    if (lowerText.includes('rice') || lowerText.includes('paddy')) {
        setTimeout(() => {
            addMessage("Rice is a great choice! When do you plan to sow the seeds?");
        }, 1000);
    } else if (lowerText.includes('wheat')) {
        setTimeout(() => {
            addMessage("Wheat is suitable for your soil conditions. What is the total area of your farm in acres?");
        }, 1000);
    } else if (lowerText.includes('vegetable') || lowerText.includes('vegetables')) {
        setTimeout(() => {
            addMessage("Growing vegetables can be profitable. Which specific vegetables are you interested in?");
        }, 1000);
    } else if (lowerText.includes('acre') || lowerText.includes('hectare')) {
        setTimeout(() => {
            addMessage("Thank you for sharing your farm size. How is the water availability in your area?");
        }, 1000);
    } else if (lowerText.includes('water') || lowerText.includes('irrigation')) {
        setTimeout(() => {
            addMessage("Based on your soil report and the information you've provided, I recommend using drip irrigation to conserve water. Would you like specific recommendations for fertilizers?");
        }, 1000);
    } else if (lowerText.includes('fertilizer') || lowerText.includes('fertilizers')) {
        setTimeout(() => {
            addMessage("Your soil is slightly deficient in nitrogen. I recommend using organic compost and a balanced NPK fertilizer. Would you like me to create a detailed farming schedule for you?");
        }, 1000);
    } else if (lowerText.includes('yes') || lowerText.includes('schedule')) {
        setTimeout(() => {
            addMessage("Great! I've prepared a customized farming schedule for you. You should start land preparation by the end of this month, followed by sowing in the first week of next month. I'll send this schedule to your registered phone number. Is there anything else you'd like to know?");
        }, 1000);
    } else {
        setTimeout(() => {
            addMessage("Thank you for that information. Could you tell me about the water availability in your area?");
        }, 1000);
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Initialize speech synthesis
    initSpeechSynthesis();
    
    // Analyze button click
    analyzeButton.addEventListener('click', () => {
        uploadModal.style.display = 'flex';
    });
    
    // Voice input button click
    voiceInputButton.addEventListener('click', handleVoiceInput);
    
    // Close modal buttons
    closeModalButtons.forEach(button => {
        button.addEventListener('click', () => {
            uploadModal.style.display = 'none';
            loginModal.style.display = 'none';
        });
    });
    
    // Upload area click
    uploadArea.addEventListener('click', () => {
        fileUpload.click();
    });
    
    // File selected
    fileUpload.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const fileName = e.target.files[0].name;
            uploadArea.querySelector('p').textContent = `Selected file: ${fileName}`;
        }
    });
    
    // Submit upload button
    submitUploadButton.addEventListener('click', () => {
        const file = fileUpload.files[0];
        handleFileUpload(file);
    });
    
    // Login button
    loginButton.addEventListener('click', () => {
        loginModal.style.display = 'flex';
    });
    
    // New chat button
    newChatButton.addEventListener('click', () => {
        // Clear chat messages except the first welcome message
        while (chatMessages.children.length > 1) {
            chatMessages.removeChild(chatMessages.lastChild);
        }
        
        // Add a new welcome message
        addMessage("Let's start a new analysis. Click the 'Analyze My Soil' button to upload your soil report.");
    });
    
    // Saved chats
    savedChats.forEach(chat => {
        chat.addEventListener('click', () => {
            const chatTitle = chat.querySelector('span').textContent;
            
            // Clear current chat
            while (chatMessages.children.length > 0) {
                chatMessages.removeChild(chatMessages.lastChild);
            }
            
            // Add a message about loading the saved chat
            addMessage(`Loading your saved analysis: ${chatTitle}`);
            
            // Simulate loading previous chat
            setTimeout(() => {
                addMessage("Here's your previous soil analysis. Your soil has good potassium levels but needs more nitrogen. Would you like to continue from where we left off?");
            }, 1500);
        });
    });
    
    // Prevent default form submission
    document.querySelector('.login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        loginModal.style.display = 'none';
        addMessage("You've successfully logged in. Now you can save your analyses and access them later.");
    });
    
    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === uploadModal) {
            uploadModal.style.display = 'none';
        }
        if (e.target === loginModal) {
            loginModal.style.display = 'none';
        }
    });
    
    // Welcome message with voice
    setTimeout(() => {
        const welcomeText = document.querySelector('.avatar-speech-bubble p').textContent;
        speakMessage(welcomeText);
    }, 1000);
});

// Drag and drop functionality for file upload
['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    uploadArea.addEventListener(eventName, preventDefaults, false);
});

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

['dragenter', 'dragover'].forEach(eventName => {
    uploadArea.addEventListener(eventName, highlight, false);
});

['dragleave', 'drop'].forEach(eventName => {
    uploadArea.addEventListener(eventName, unhighlight, false);
});

function highlight() {
    uploadArea.classList.add('highlight');
}

function unhighlight() {
    uploadArea.classList.remove('highlight');
}

uploadArea.addEventListener('drop', handleDrop, false);

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        fileUpload.files = files;
        const fileName = files[0].name;
        uploadArea.querySelector('p').textContent = `Selected file: ${fileName}`;
    }
}