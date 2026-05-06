import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, ArcElement,
  Title, Tooltip, Legend, PointElement, LineElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, BarElement, ArcElement,
  Title, Tooltip, Legend, PointElement, LineElement
);

// ── Shared chart defaults ────────────────────────────────────────────────────
const BASE_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#a0a0c0', font: { family: 'Inter', size: 12 } } },
    tooltip: {
      backgroundColor: '#18182a',
      borderColor: 'rgba(108,99,255,0.3)',
      borderWidth: 1,
      titleColor: '#f0f0ff',
      bodyColor: '#a0a0c0',
    },
  },
  scales: {
    x: {
      ticks: { color: '#5a5a80', font: { size: 11 } },
      grid: { color: 'rgba(255,255,255,0.04)' },
    },
    y: {
      ticks: { color: '#5a5a80', font: { size: 11 } },
      grid: { color: 'rgba(255,255,255,0.04)' },
    },
  },
};

const GRADIENT_COLORS = [
  'rgba(108, 99, 255, 0.8)', 'rgba(168, 85, 247, 0.8)',
  'rgba(59, 130, 246, 0.8)', 'rgba(16, 185, 129, 0.8)',
  'rgba(245, 158, 11, 0.8)', 'rgba(239, 68, 68, 0.8)',
  'rgba(20, 184, 166, 0.8)', 'rgba(236, 72, 153, 0.8)',
];

// ── Skills Bar Chart ─────────────────────────────────────────────────────────
export const SkillsChart = ({ data }) => {
  if (!data?.length) return <div className="chart-empty">No skill data available.</div>;

  const chartData = {
    labels: data.map((d) => d.skill),
    datasets: [{
      label: 'Jobs requiring this skill',
      data: data.map((d) => d.count),
      backgroundColor: data.map((_, i) => GRADIENT_COLORS[i % GRADIENT_COLORS.length]),
      borderColor: data.map((_, i) => GRADIENT_COLORS[i % GRADIENT_COLORS.length].replace('0.8', '1')),
      borderWidth: 1,
      borderRadius: 6,
    }],
  };

  const options = {
    ...BASE_OPTIONS,
    indexAxis: 'y',
    plugins: {
      ...BASE_OPTIONS.plugins,
      legend: { display: false },
    },
    scales: {
      x: { ...BASE_OPTIONS.scales.x, beginAtZero: true },
      y: { ...BASE_OPTIONS.scales.y, ticks: { color: '#a0a0c0', font: { size: 11 } } },
    },
  };

  return <Bar data={chartData} options={options} />;
};

// ── Location Horizontal Bar Chart ────────────────────────────────────────────
export const LocationChart = ({ data }) => {
  if (!data?.length) return <div className="chart-empty">No location data available.</div>;

  const chartData = {
    labels: data.map((d) => d.location),
    datasets: [{
      label: 'Job openings',
      data: data.map((d) => d.count),
      backgroundColor: 'rgba(59, 130, 246, 0.7)',
      borderColor: 'rgba(59, 130, 246, 1)',
      borderWidth: 1,
      borderRadius: 6,
    }],
  };

  const options = {
    ...BASE_OPTIONS,
    indexAxis: 'y',
    plugins: { ...BASE_OPTIONS.plugins, legend: { display: false } },
    scales: {
      x: { ...BASE_OPTIONS.scales.x, beginAtZero: true },
      y: { ...BASE_OPTIONS.scales.y },
    },
  };

  return <Bar data={chartData} options={options} />;
};

// ── Job Type Doughnut Chart ───────────────────────────────────────────────────
export const JobTypeChart = ({ data }) => {
  if (!data?.length) return <div className="chart-empty">No job type data available.</div>;

  const chartData = {
    labels: data.map((d) => d.type),
    datasets: [{
      data: data.map((d) => d.count),
      backgroundColor: GRADIENT_COLORS,
      borderColor: GRADIENT_COLORS.map((c) => c.replace('0.8', '1')),
      borderWidth: 2,
    }],
  };

  const options = {
    ...BASE_OPTIONS,
    scales: undefined, // Doughnut has no scales
    plugins: {
      ...BASE_OPTIONS.plugins,
      legend: { position: 'bottom', labels: { color: '#a0a0c0', padding: 16, font: { size: 12 } } },
    },
  };

  return <Doughnut data={chartData} options={options} />;
};

// ── Experience Level Bar Chart ───────────────────────────────────────────────
export const ExperienceChart = ({ data }) => {
  if (!data?.length) return <div className="chart-empty">No experience data available.</div>;

  const LABELS = { 0: 'Fresher (0y)', 1: '1 yr', 2: '2 yrs', 4: '4+ yrs', 7: '7+ yrs', '11+': '11+ yrs' };

  const chartData = {
    labels: data.map((d) => LABELS[d._id] || `${d._id}+`),
    datasets: [{
      label: 'Jobs',
      data: data.map((d) => d.count),
      backgroundColor: 'rgba(16, 185, 129, 0.7)',
      borderColor: 'rgba(16, 185, 129, 1)',
      borderWidth: 1,
      borderRadius: 6,
    }],
  };

  const options = {
    ...BASE_OPTIONS,
    plugins: { ...BASE_OPTIONS.plugins, legend: { display: false } },
    scales: {
      x: { ...BASE_OPTIONS.scales.x },
      y: { ...BASE_OPTIONS.scales.y, beginAtZero: true },
    },
  };

  return <Bar data={chartData} options={options} />;
};
