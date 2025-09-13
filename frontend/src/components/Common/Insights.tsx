import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from './Toast';
import Header from './Header';
import Navbar from './Navbar';
import Footer from './Footer';
import LoadingSpinner from './LoadingSpinner';
import axios from 'axios';
import '../../styles/Insights.css';

interface AnalysisData {
  date: string;
  score: number;
  category: string;
  riskLevel: 'low' | 'medium' | 'high';
}

interface InsightsStats {
  totalAnalyses: number;
  averageScore: number;
  improvementRate: number;
  riskDistribution: {
    low: number;
    medium: number;
    high: number;
  };
  monthlyTrends: AnalysisData[];
  categoryBreakdown: {
    [key: string]: number;
  };
  recentAnalyses: AnalysisData[];
}

const Insights: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('6months');
  const [insights, setInsights] = useState<InsightsStats>({
    totalAnalyses: 0,
    averageScore: 0,
    improvementRate: 0,
    riskDistribution: { low: 0, medium: 0, high: 0 },
    monthlyTrends: [],
    categoryBreakdown: {},
    recentAnalyses: []
  });

  useEffect(() => {
    fetchInsights();
  }, [timeRange]);

  const fetchInsights = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/insights?timeRange=${timeRange}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      
      if (response.data.insights) {
        setInsights(response.data.insights);
      } else {
        // Mock data for demonstration
        setInsights({
          totalAnalyses: 24,
          averageScore: 78.5,
          improvementRate: 12.3,
          riskDistribution: { low: 15, medium: 7, high: 2 },
          monthlyTrends: [
            { date: '2024-01', score: 72, category: 'oral-health', riskLevel: 'medium' },
            { date: '2024-02', score: 75, category: 'oral-health', riskLevel: 'medium' },
            { date: '2024-03', score: 78, category: 'oral-health', riskLevel: 'low' },
            { date: '2024-04', score: 81, category: 'oral-health', riskLevel: 'low' },
            { date: '2024-05', score: 79, category: 'oral-health', riskLevel: 'low' },
            { date: '2024-06', score: 83, category: 'oral-health', riskLevel: 'low' }
          ],
          categoryBreakdown: {
            'Gum Health': 8,
            'Tooth Decay': 6,
            'Oral Hygiene': 5,
            'Plaque Build-up': 3,
            'Other': 2
          },
          recentAnalyses: [
            { date: '2024-06-15', score: 85, category: 'Gum Health', riskLevel: 'low' },
            { date: '2024-06-10', score: 78, category: 'Tooth Decay', riskLevel: 'medium' },
            { date: '2024-06-05', score: 82, category: 'Oral Hygiene', riskLevel: 'low' },
            { date: '2024-05-28', score: 76, category: 'Plaque Build-up', riskLevel: 'medium' },
            { date: '2024-05-22', score: 88, category: 'Gum Health', riskLevel: 'low' }
          ]
        });
      }
    } catch (error) {
      console.error('Error fetching insights:', error);
      showToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to load insights data'
      });
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return '#4CAF50';
      case 'medium': return '#FF9800';
      case 'high': return '#f44336';
      default: return '#666';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    return '#f44336';
  };

  const renderTrendChart = () => {
    const maxScore = Math.max(...insights.monthlyTrends.map(d => d.score));
    const minScore = Math.min(...insights.monthlyTrends.map(d => d.score));
    const range = maxScore - minScore || 1;

    return (
      <div className="trend-chart">
        <div className="chart-container">
          <svg viewBox="0 0 400 200" className="chart-svg">
            {/* Grid lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <line
                key={i}
                x1="40"
                y1={40 + (i * 32)}
                x2="380"
                y2={40 + (i * 32)}
                stroke="#e0e0e0"
                strokeWidth="1"
              />
            ))}
            
            {/* Trend line */}
            <polyline
              fill="none"
              stroke="#667eea"
              strokeWidth="3"
              points={insights.monthlyTrends.map((data, index) => {
                const x = 60 + (index * 50);
                const y = 180 - ((data.score - minScore) / range) * 120;
                return `${x},${y}`;
              }).join(' ')}
            />
            
            {/* Data points */}
            {insights.monthlyTrends.map((data, index) => {
              const x = 60 + (index * 50);
              const y = 180 - ((data.score - minScore) / range) * 120;
              return (
                <g key={index}>
                  <circle
                    cx={x}
                    cy={y}
                    r="4"
                    fill={getScoreColor(data.score)}
                    stroke="white"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#666"
                  >
                    {data.score}
                  </text>
                </g>
              );
            })}
            
            {/* X-axis labels */}
            {insights.monthlyTrends.map((data, index) => {
              const x = 60 + (index * 50);
              return (
                <text
                  key={index}
                  x={x}
                  y={195}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#666"
                >
                  {new Date(data.date).toLocaleDateString('en-US', { month: 'short' })}
                </text>
              );
            })}
          </svg>
        </div>
      </div>
    );
  };

  const renderRiskDistribution = () => {
    const total = insights.riskDistribution.low + insights.riskDistribution.medium + insights.riskDistribution.high;
    if (total === 0) return null;

    return (
      <div className="risk-distribution">
        <div className="risk-chart">
          <svg viewBox="0 0 200 200" className="pie-chart">
            {(() => {
              let currentAngle = 0;
              const radius = 80;
              const centerX = 100;
              const centerY = 100;
              
              return Object.entries(insights.riskDistribution).map(([risk, count], index) => {
                if (count === 0) return null;
                
                const percentage = (count / total) * 100;
                const angle = (count / total) * 360;
                const startAngle = currentAngle;
                const endAngle = currentAngle + angle;
                
                const x1 = centerX + radius * Math.cos((startAngle * Math.PI) / 180);
                const y1 = centerY + radius * Math.sin((startAngle * Math.PI) / 180);
                const x2 = centerX + radius * Math.cos((endAngle * Math.PI) / 180);
                const y2 = centerY + radius * Math.sin((endAngle * Math.PI) / 180);
                
                const largeArcFlag = angle > 180 ? 1 : 0;
                
                const pathData = [
                  `M ${centerX} ${centerY}`,
                  `L ${x1} ${y1}`,
                  `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                  'Z'
                ].join(' ');
                
                currentAngle += angle;
                
                return (
                  <path
                    key={risk}
                    d={pathData}
                    fill={getRiskColor(risk)}
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              });
            })()
            }
          </svg>
        </div>
        <div className="risk-legend">
          {Object.entries(insights.riskDistribution).map(([risk, count]) => {
            if (count === 0) return null;
            const percentage = ((count / total) * 100).toFixed(1);
            return (
              <div key={risk} className="legend-item">
                <div 
                  className="legend-color" 
                  style={{ backgroundColor: getRiskColor(risk) }}
                ></div>
                <span className="legend-label">
                  {risk.charAt(0).toUpperCase() + risk.slice(1)} Risk ({percentage}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="insights-page">
      <Header />
      <Navbar />
      
      <div className="insights-container">
        <div className="insights-header">
          <div className="header-content">
            <h1>📊 Health Insights</h1>
            <p>Comprehensive analysis of your oral health journey</p>
          </div>
          
          <div className="time-range-selector">
            <select 
              value={timeRange} 
              onChange={(e) => setTimeRange(e.target.value)}
              className="time-select"
            >
              <option value="3months">Last 3 Months</option>
              <option value="6months">Last 6 Months</option>
              <option value="1year">Last Year</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>

        <div className="insights-grid">
          {/* Key Metrics */}
          <div className="metrics-row">
            <div className="metric-card">
              <div className="metric-icon">📈</div>
              <div className="metric-content">
                <h3>Total Analyses</h3>
                <div className="metric-value">{insights.totalAnalyses}</div>
                <div className="metric-subtitle">Completed screenings</div>
              </div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">⭐</div>
              <div className="metric-content">
                <h3>Average Score</h3>
                <div className="metric-value" style={{ color: getScoreColor(insights.averageScore) }}>
                  {insights.averageScore.toFixed(1)}
                </div>
                <div className="metric-subtitle">Health rating</div>
              </div>
            </div>
            
            <div className="metric-card">
              <div className="metric-icon">📊</div>
              <div className="metric-content">
                <h3>Improvement</h3>
                <div className="metric-value" style={{ color: insights.improvementRate > 0 ? '#4CAF50' : '#f44336' }}>
                  {insights.improvementRate > 0 ? '+' : ''}{insights.improvementRate.toFixed(1)}%
                </div>
                <div className="metric-subtitle">vs previous period</div>
              </div>
            </div>
          </div>

          {/* Trend Analysis */}
          <div className="chart-section">
            <div className="section-header">
              <h2>📈 Health Score Trends</h2>
              <p>Track your progress over time</p>
            </div>
            {renderTrendChart()}
          </div>

          {/* Risk Distribution and Category Breakdown */}
          <div className="analysis-row">
            <div className="risk-section">
              <div className="section-header">
                <h2>⚠️ Risk Distribution</h2>
                <p>Analysis risk levels</p>
              </div>
              {renderRiskDistribution()}
            </div>
            
            <div className="category-section">
              <div className="section-header">
                <h2>🏷️ Category Breakdown</h2>
                <p>Analysis by health category</p>
              </div>
              <div className="category-list">
                {Object.entries(insights.categoryBreakdown).map(([category, count]) => {
                  const total = Object.values(insights.categoryBreakdown).reduce((a, b) => a + b, 0);
                  const percentage = ((count / total) * 100).toFixed(1);
                  return (
                    <div key={category} className="category-item">
                      <div className="category-info">
                        <span className="category-name">{category}</span>
                        <span className="category-count">{count} analyses</span>
                      </div>
                      <div className="category-bar">
                        <div 
                          className="category-fill"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="category-percentage">{percentage}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Analyses */}
          <div className="recent-section">
            <div className="section-header">
              <h2>🕒 Recent Analyses</h2>
              <p>Your latest health screenings</p>
            </div>
            <div className="recent-list">
              {insights.recentAnalyses.map((analysis, index) => (
                <div key={index} className="recent-item">
                  <div className="recent-date">
                    {new Date(analysis.date).toLocaleDateString()}
                  </div>
                  <div className="recent-category">{analysis.category}</div>
                  <div className="recent-score" style={{ color: getScoreColor(analysis.score) }}>
                    {analysis.score}
                  </div>
                  <div className="recent-risk">
                    <span 
                      className="risk-badge"
                      style={{ backgroundColor: getRiskColor(analysis.riskLevel) }}
                    >
                      {analysis.riskLevel.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <Footer />
    </div>
  );
};

export default Insights;