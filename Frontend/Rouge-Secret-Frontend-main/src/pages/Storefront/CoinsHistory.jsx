// CoinsHistory.jsx
import React from "react";
import "./CoinsHistory.css";

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";


const pieData = [
  { name: "Savings", value: 400 },
  { name: "Spending", value: 300 },
  { name: "Investments", value: 300 },
  { name: "Others", value: 200 },
];

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

const barData = [
  { name: "Week 1", earnings: 1000 },
  { name: "Week 2", earnings: 2500 },
  { name: "Week 3", earnings: 800 },
  { name: "Week 4", earnings: 2400 },
];

const CoinsHistory = () => {
  return (
    <div className="overview-container">
      <h2>Overview</h2>

     <div className="section">
        <div className="left">
          <h3>Coins History</h3>
          <div className="box">
            <p>Highest Coins  - 1000000 </p>
            <p>This Month Made - 100000 </p>
            <p>This month Spend - 1000  </p>
          </div>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width={200} height={170}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

     <div className="section">
        <div className="left">
          <h3>Coins Balance</h3>
          <div className="box">
            <p>Currunt Coins Balance </p>
            <p>100000 </p>
          </div>
        </div>
        </div>
     

      <div className="section">
        <div className="left">
          <h3>Earnings</h3>
          <div className="box">
            <p>Monthly Earnings</p>
            <h4>$ 4000</h4>
          </div>
        </div>
        <div className="chart-box">
          <ResponsiveContainer width={300} height={200}>
            <BarChart data={barData}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="earnings" fill="#4285F4" barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default CoinsHistory;
