const API_URL = 'http://localhost:3000/api';

// ============= AUTHENTICATION =============

async function signupUser(event) {
    event.preventDefault();
    console.log("Checking connection..."); 

    try {
        const res = await fetch(`${API_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                name: document.getElementById('name').value,
                email: document.getElementById('email').value,
                password: document.getElementById('password').value,
                role: document.getElementById('role').value
            })
        });

        const data = await res.json();
        alert(data.message);
    } catch (error) {
        console.error("Detailed Error:", error);
        alert("Server is NOT responding. Did you run 'node server.js' in terminal?");
    }
}

async function loginUser(event) {
    event.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (data.success) {
            localStorage.setItem('petUser', JSON.stringify(data.user));
            window.location.href = data.user.role === 'admin' ? 'admin.html' : 'welcome.html';
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert("Server Offline!");
    }
}

function logout() {
    localStorage.removeItem('petUser');
    window.location.href = 'index.html';
}

// ============= CUSTOMER FUNCTIONS =============

async function loadPetCards() {
    const grid = document.getElementById('petGrid');
    if (!grid) return;

    try {
        const res = await fetch(`${API_URL}/pets`);
        const data = await res.json();
        
        console.log("📦 Pets data received:", data);
        
        if (data.success && data.pets && data.pets.length > 0) {
            grid.innerHTML = data.pets.map(pet => {
                console.log(`Pet: ${pet.name}, Image exists: ${!!pet.image}, Length: ${pet.image ? pet.image.length : 0}`);
                
                // Determine image source
                let imgSrc = 'https://via.placeholder.com/300x200/005f6b/ffffff?text=No+Image';
                
                if (pet.image && pet.image.length > 100) {
    imgSrc = pet.image;
} else if (pet.image_url && pet.image_url.length > 100) {
    imgSrc = pet.image_url;  
}
                
                return `
                    <div class="pet-card">
                        <img src="${imgSrc}" 
                             alt="${pet.name}" 
                             onerror="this.onerror=null; this.src='https://via.placeholder.com/300x200/d63031/ffffff?text=Image+Error';"
                             style="width:100%; height:350px; object-fit:cover; object-position:center;" />
                        <h3>${pet.name}</h3>
                        <p style="color:#666; font-size:14px;">${pet.species} • ${pet.breed || 'Mixed'}</p>
                        <div class="price-tag">Rs. ${parseFloat(pet.price).toLocaleString()}</div>
                        ${pet.vaccination_status === 'due' ? 
                            '<span class="vax-alert">⚠️ Vaccination Due</span>' : 
                            pet.vaccination_status === 'completed' ?
                            '<span style="color:green; font-size:12px; font-weight:600;">✅ Vaccinated</span>' :
                            '<span style="color:orange; font-size:12px; font-weight:600;">⏳ Pending</span>'}
                        <button class="btn-yellow" onclick="window.location.href='buy-pet.html?petId=${pet.id}'">🛒 Buy Now</button>
                    </div>
                `;
            }).join('');
        } else {
            grid.innerHTML = "<p style='text-align:center; grid-column:1/-1; color:#999;'>No pets available yet. Admin will add soon!</p>";
        }
    } catch (e) {
        console.error("❌ Connection error:", e);
        grid.innerHTML = "<p style='text-align:center; grid-column:1/-1; color:red;'>❌ Error loading pets</p>";
    }
}

async function placeOrder(event) {
    event.preventDefault();
    
    const userJson = localStorage.getItem('petUser');
    if (!userJson) {
        alert("Please login first!");
        window.location.href = 'login.html';
        return;
    }
    
    const user = JSON.parse(userJson);
    
    
    const pId = document.getElementById('buyPetId').value;
    const cName = document.getElementById('custName').value;
    const addr = document.getElementById('address').value;

    if(!pId) { alert("Pet ID missing!"); return; }

    const orderData = {
        userId: user.id, 
        petId: pId,
        custName: cName,
        address: addr
    };

    console.log("Sending Order Data:", orderData);

    try {
        const res = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(orderData)
        });
        
        const data = await res.json();
        if (data.success) {
            alert("✅ Order Placed Successfully!");
            window.location.href = 'order.html'; 
        } else {
            // Error handling fixed
            alert("❌ Order failed: " + (data.message || data.error || "Unknown Error"));
        }
    } catch (e) { 
        console.error("Fetch Error:", e);
        alert("⚠️ Server error while placing order."); 
    }
}
function loadPetDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const petId = urlParams.get('petId');
    console.log("URL PetID:", petId);
    
    if (petId) {
        document.getElementById('buyPetId').value = petId;
    } else {
        alert("No Pet Selected! Redirecting...");
        window.location.href = 'welcome.html';
    }
}
// Is function ko script.js mein update karein
async function loadCustomerOrders() {
    const userJson = localStorage.getItem('petUser');
    if (!userJson) {
        window.location.href = 'login.html';
        return;
    }
    const user = JSON.parse(userJson);

    try {
        const res = await fetch(`${API_URL}/customer/orders/${user.id}`);
        const data = await res.json();
        const table = document.getElementById('orderTableBody');
        
        if(table && data.orders && data.orders.length > 0) {
            table.innerHTML = data.orders.map(o => `
                <tr>
                    <td>#ORD-${o.id}</td>
                    <td>${o.pet_name}</td>
                    <td>Rs. ${parseFloat(o.price).toLocaleString()}</td>
                    <td><span class="status-badge ${o.status.toLowerCase()}">${o.status}</span></td>
                    <td>
                        ${o.status === 'pending' ? 
                            `<button class="btn-cancel" onclick="cancelOrder(${o.id})">❌ Cancel Order</button>` : 
                            `<span style="color:#999; font-size:12px;">Finalized</span>`
                        }
                    </td>
                </tr>
            `).join('');
        } else if (table) {
            table.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#999;">No orders yet</td></tr>';
        }
    } catch (err) {
        console.error("Error loading orders:", err);
    }
}

async function cancelOrder(orderId) {
    if (!confirm("Are you sure?")) return;

    try {
      
        const res = await fetch(`${API_URL}/orders/cancel/${orderId}`, {
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' }
        });
        
        const data = await res.json();
        if (data.success) {
            alert("✅ Order Cancelled!");
            loadCustomerOrders(); 
        } else {
            alert("❌ Error: " + data.error);
        }
    } catch (err) {
        console.error("Fetch error:", err);
        alert("⚠️ Server error!"); 
    }
}

// ============= ADMIN FUNCTIONS =============

let allPetsData = [];

async function loadAdminDashboard() {
    const user = JSON.parse(localStorage.getItem('petUser'));
    
    if (!user || user.role !== 'admin') {
        alert("⚠️ Admin access only!");
        window.location.href = 'login.html';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/pets`);
        const data = await res.json();
        const table = document.getElementById('adminPetTable');
        
        if(data.success && data.pets && data.pets.length > 0) {
            allPetsData = data.pets;
            
            table.innerHTML = data.pets.map(p => `
                <tr>
                    <td>#${p.id}</td>
                    <td>${p.name}</td>
                    <td>${p.species}</td>
                    <td>${p.breed || 'Mixed'}</td>
                    <td>Rs. ${parseFloat(p.price).toLocaleString()}</td>
                    <td>
                        <span class="status-badge ${p.vaccination_status === 'completed' ? 'approved' : p.vaccination_status === 'due' ? 'cancelled' : 'pending'}">
                            ${p.vaccination_status === 'completed' ? '✅ Completed' : 
                              p.vaccination_status === 'due' ? '⚠️ Due' : 
                              '⏳ Pending'}
                        </span>
                    </td>
                    <td>
                        <div class="action-btns">
                            <button class="btn-edit" onclick="openEditModal(${p.id})">✏️ Edit</button>
                            <button class="btn-delete" onclick="deletePet(${p.id})">🗑️ Delete</button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } else if (table) {
            table.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#999;">No pets in inventory</td></tr>';
        }
    } catch (err) {
        console.error("Error loading admin dashboard:", err);
        alert("⚠️ Error loading pets. Please check if server is running.");
    }
}

async function loadAllOrders() {
    const user = JSON.parse(localStorage.getItem('petUser'));
    
    if (!user || user.role !== 'admin') {
        alert("⚠️ Admin access only!");
        window.location.href = 'login.html';
        return;
    }

    try {
        const res = await fetch(`${API_URL}/admin/orders`);
        const data = await res.json();
        const table = document.getElementById('adminOrderTable');
        
        if(table && data.orders && data.orders.length > 0) {
            table.innerHTML = data.orders.map(o => `
                <tr>
                    <td>#${o.id}</td>
                    <td>${o.customer_name}</td>
                    <td>${o.pet_name}</td>
                    <td>Rs. ${parseFloat(o.price).toLocaleString()}</td>
                    <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis;">${o.address}</td>
                    <td><span class="status-badge ${o.status.toLowerCase()}">${o.status.toUpperCase()}</span></td>
                    <td>
                        <div class="action-btns">
                            ${o.status === 'pending' ? `
                                <button class="btn-tick" onclick="updateStatus(${o.id}, 'approved')">✓ Approve</button>
                                <button class="btn-cross" onclick="updateStatus(${o.id}, 'cancelled')">✗ Reject</button>
                            ` : '<span style="color:#999;">-</span>'}
                        </div>
                    </td>
                </tr>
            `).join('');
        } else if (table) {
            table.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#999;">No orders received yet</td></tr>';
        }
    } catch (err) {
        console.error("Error loading orders:", err);
    }
}

async function updateStatus(id, status) {
    try {
        const res = await fetch(`${API_URL}/orders/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        
        const data = await res.json();
        
        if (data.success) {
            alert(`✅ Order ${status === 'approved' ? 'Approved' : 'Rejected'} successfully!`);
            loadAllOrders();
        } else {
            alert("❌ Could not update order status");
        }
    } catch (err) {
        console.error("Error updating order:", err);
        alert("⚠️ Error updating order status");
    }
}

// ============= EDIT & DELETE PET FUNCTIONS =============

function openEditModal(petId) {
    const pet = allPetsData.find(p => p.id === petId);
    
    if (!pet) {
        alert("❌ Pet not found!");
        return;
    }
    
    document.getElementById('editPetId').value = pet.id;
    document.getElementById('editPetName').value = pet.name;
    document.getElementById('editPetSpecies').value = pet.species;
    document.getElementById('editPetBreed').value = pet.breed || '';
    document.getElementById('editPetPrice').value = pet.price;
    document.getElementById('editPetVax').value = pet.vaccination_status;
    
    document.getElementById('editModal').classList.add('active');
}

function closeEditModal(event) {
    const modal = document.getElementById('editModal');
    if (!event || event === true || event.target === modal || event.target.classList.contains('modal-close')) {
        modal.classList.remove('active');
    }
}

async function updatePet(event) {
    event.preventDefault();
    
    const petId = document.getElementById('editPetId').value;
    const petData = {
        name: document.getElementById('editPetName').value,
        species: document.getElementById('editPetSpecies').value,
        breed: document.getElementById('editPetBreed').value,
        price: parseFloat(document.getElementById('editPetPrice').value),
        vaccination_status: document.getElementById('editPetVax').value
    };

    try {
        const res = await fetch(`${API_URL}/pets/${petId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(petData)
        });

        const data = await res.json();

        if (data.success) {
            alert("✅ Pet updated successfully!");
            closeEditModal(true);
            await loadAdminDashboard();
        } else {
            alert("❌ Failed to update: " + data.error);
        }
    } catch (err) {
        console.error("❌ Error:", err);
        alert("⚠️ Server error!");
    }
}

async function deletePet(petId) {
    if (!confirm("⚠️ Delete this pet?")) return;

    try {
        const res = await fetch(`${API_URL}/pets/${petId}`, { method: 'DELETE' });
        const data = await res.json();

        if (data.success) {
            alert("✅ Pet deleted!");
            loadAdminDashboard();
        } else {
            alert("❌ Failed: " + data.error);
        }
    } catch (err) {
        console.error("Error:", err);
        alert("⚠️ Server error!");
    }
}

// ============= ADD PET FUNCTIONS =============

function previewPetImage(event) {
    const file = event.target.files[0];
    if (file) {
        // Change from 2MB to 5MB
        if (file.size > 8 * 1024 * 1024) {  // ✅ 5MB limit
            alert('❌ Image too large (max 5MB)');
            event.target.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('previewImg').src = e.target.result;
            document.getElementById('imagePreview').style.display = 'block';
            document.getElementById('imageName').textContent = `${file.name} (${(file.size/1024).toFixed(2)} KB)`;
        }
        reader.readAsDataURL(file);
    }
}

async function addPet(event) {
    event.preventDefault();
    
    const fileInput = document.getElementById('pImage');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('❌ Please select an image!');
        return;
    }

    const reader = new FileReader();
    reader.onload = async function(e) {
        const petData = {
            name: document.getElementById('pName').value,
            species: document.getElementById('pSpecies').value,
            breed: document.getElementById('pBreed').value,
            price: document.getElementById('pPrice').value,
            vaccination_status: document.getElementById('pVax').value,
            image: e.target.result
        };

        console.log("📤 Sending pet data, image length:", petData.image.length);

        try {
            const res = await fetch(`${API_URL}/pets`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(petData)
            });
            
            const data = await res.json();
            
            if(data.success) {
                alert("✅ Pet added successfully!");
                document.getElementById('addPetForm').reset();
                document.getElementById('imagePreview').style.display = 'none';
                loadAdminDashboard();
            } else {
                alert("❌ Error: " + (data.error || "Could not add pet"));
            }
        } catch (err) {
            console.error("Error:", err);
            alert("⚠️ Server Error!");
        }
    };
    
    reader.readAsDataURL(file);
}

function admin() {
    const user = JSON.parse(localStorage.getItem('petUser'));
    if(!user || user.role !== 'admin') {
        alert("Access Denied! Admins Only.");
        return window.location.href = 'welcome.html';
    } else {
        window.location.href = 'admin.html';
    }
}
