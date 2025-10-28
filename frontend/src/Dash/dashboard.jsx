import React, { useEffect, useState } from 'react';
import './styles.css';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const Dashboard = () => {
    const { authHeader, logout } = useAuth();
    const [profile, setProfile] = useState({ name: '', email: '', phone: '', holdings: [] });
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editName, setEditName] = useState('');

    useEffect(() => {
        let ignore = false;
        (async () => {
            try {
                const data = await api.me(authHeader());
                if (!ignore) {
                    setProfile(data);
                    setEditName(data.name || '');
                }
            } catch (e) {
                console.error(e);
            }
        })();
        return () => { ignore = true; };
    }, []);

    const saveName = async () => {
        try {
            const res = await api.updateMe({ name: editName }, authHeader());
            setProfile((p) => ({ ...p, name: res.name }));
        } catch (e) {
            alert(e.message || 'Failed to update');
        }
    };

    return (
        <>
        <div className="app-container">
            
            <header className="header">
                <div className="header-content">
                    <div className="logo">STONKS</div>
                    
                    <nav className="header-nav">
                        <a href="#" className="nav-link">Dashboard</a>
                        <a href="#" className="nav-link">Trade</a>
                        <a href="#" className="nav-link">Portfolio</a>
                        <a href="#" className="nav-link">Rules</a>
                        <a href="#" className="nav-link">Reports</a>
                    </nav>
                    
                    <button className="avatar-button" title="Profile" onClick={() => setDrawerOpen(true)}>
                        <span className="avatar-initials">{(profile?.name || profile?.email || 'U').charAt(0).toUpperCase()}</span>
                    </button>
                </div>
            </header>

            <main className="dashboard-grid-container">
                <div className="dashboard-grid">

                    {/* Left Column (3/5 width) */}
                    <div className="col-left flex-col-space">
                        
                        {/* Live Stock Updates */}
                        <div className="card card-live-updates">
                            <h2 className="card-title title-dark">Live Stock Updates</h2>
                            <table className="data-table">
                                <thead>
                                    <tr className="table-header-row">
                                        <th>Stock</th>
                                        <th>Price</th>
                                        <th>% Change</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="table-row">
                                        <td>TCS</td>
                                        <td>₹3921</td>
                                        <td className="text-success font-medium">+1.2% <span className="arrow">▲</span></td>
                                    </tr>
                                    <tr className="table-row">
                                        <td>INFY</td>
                                        <td>₹1425</td>
                                        <td className="text-error font-medium">-0.8% <span className="arrow">▼</span></td>
                                    </tr>
                                    <tr className="table-row-no-border">
                                        <td>RELIANCE</td>
                                        <td>₹2540</td>
                                        <td className="text-success font-medium">+0.5% <span className="arrow">▲</span></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Portfolio Snapshot */}
                        <div className="card card-portfolio">
                            <h2 className="card-title title-accent">Portfolio Snapshot</h2>
                            <table className="data-table">
                                <thead>
                                    <tr className="table-header-row">
                                        <th>Stock</th>
                                        <th>Qty</th>
                                        <th>Avg Price</th>
                                        <th>P&L</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="table-row">
                                        <td>TCS</td>
                                        <td>5</td>
                                        <td>₹3900</td>
                                        <td className="text-success font-medium">₹105 <span className="arrow">▲</span></td>
                                    </tr>
                                    <tr className="table-row-no-border">
                                        <td>INFY</td>
                                        <td>10</td>
                                        <td>₹1450</td>
                                        <td className="text-error font-medium">₹250 <span className="arrow">▼</span></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Right Column (2/5 width) */}
                    <div className="col-right flex-col-space">
                        
                        {/* Quick Trade Input */}
                        <div className="card card-trade">
                            <h2 className="card-title title-dark">Quick Trade Input</h2>
                            <div className="trade-inputs">
                                <input type="text" placeholder="Stock name (e.g., TCS)" className="trade-input input-stock" />
                                <input type="number" placeholder="Quantity" className="trade-input input-quantity" />
                            </div>
                            <div className="trade-buttons">
                                <button className="btn btn-buy">Buy</button>
                                <button className="btn btn-sell">Sell</button>
                            </div>
                        </div>

                        {/* Saved Rules */}
                        <div className="card card-rules">
                            <h2 className="card-title title-dark">Saved Rules</h2>
                            <ul className="rules-list">
                                <li className="rule-item"><span className="rule-icon">⚙️</span> If NIFTY greater than 25000 &rarr; Buy INFY</li>
                                <li className="rule-item"><span className="rule-icon">⚙️</span> If TCS &lt; 3800 &rarr; Sell 5 TCS</li>
                            </ul>
                            <button className="btn btn-primary btn-full-width">+ Add Rule</button>
                        </div>

                        {/* Reports */}
                        <div className="card card-reports">
                            <h2 className="card-title title-dark">Reports</h2>
                            <p className="report-text">Last Trade: <strong className="text-strong">TCS – 2 Shares Bought</strong></p>
                            <button className="btn btn-secondary btn-full-width btn-download">
                                <span className="download-icon">⬇️</span> Download Report
                            </button>
                        </div>
                    </div>
                </div>
            </main>
    </div>
        
        {/* Right Drawer */}
    <div className={`drawer-overlay ${drawerOpen ? 'open' : ''}`} onClick={() => setDrawerOpen(false)} />
        <aside className={`drawer ${drawerOpen ? 'open' : ''}`}>
            <div className="drawer-header">
                <h3>Profile</h3>
                <button className="drawer-close" onClick={() => setDrawerOpen(false)}>×</button>
            </div>
            <div className="drawer-content">
                <div className="drawer-section">
                    <label className="drawer-label">Email</label>
                    <div className="drawer-value">{profile.email}</div>
                </div>
                <div className="drawer-section">
                    <label className="drawer-label">Name</label>
                    <input className="drawer-input" value={editName} onChange={(e)=>setEditName(e.target.value)} placeholder="Your name" />
                    <button className="btn btn-primary btn-full-width" style={{marginTop:'0.5rem'}} onClick={saveName}>Save Name</button>
                </div>
                <div className="drawer-section">
                    <label className="drawer-label">Current Holdings</label>
                    {(profile.holdings && profile.holdings.length>0) ? (
                        <ul className="holdings-list">
                            {profile.holdings.map((h, i)=> (
                                <li key={i} className="holding-item">
                                    <span>{h.symbol}</span>
                                    <span>{h.quantity} @ ₹{h.average}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="drawer-muted">No holdings yet.</div>
                    )}
                </div>
                <button className="btn btn-secondary btn-full-width" onClick={logout}>Logout</button>
            </div>
        </aside>
        </>
    );
};

export default Dashboard;