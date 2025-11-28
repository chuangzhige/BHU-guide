/**
 * UI交互模块
 * 地图渲染、事件处理、路径规划等
 */

// 全局状态
let canvas, ctx;
let selectedStart = null;
let selectedEnd = null;
let highlightedPath = [];
let selectedSpot = null;
let scale = 1;
let offsetX = 0, offsetY = 0;

// 颜色配置
const COLORS = {
    spot: '#2e7d32',
    spotHover: '#43a047',
    spotSelected: '#1b5e20',
    spotStart: '#4CAF50',
    spotEnd: '#f44336',
    path: '#78909c',
    pathHighlight: '#2196F3',
    text: '#263238',
    grid: 'rgba(200, 200, 200, 0.2)'
};

// 初始化UI
document.addEventListener('DOMContentLoaded', function() {
    console.log('初始化UI...');

    showLoading(true);

    try {
        // 初始化数据
        const { spots, graph } = initializeData();
        window.sceneryGraph = graph; // 存储到全局

        // 初始化画布
        canvas = document.getElementById('mapCanvas');
        ctx = canvas.getContext('2d');

        // 设置画布尺寸
        resizeCanvas();
        calculateScale();

        // 渲染初始界面
        renderSpotList(spots);
        renderPathSelectors(spots);
        drawMap(graph);

        // 绑定事件
        bindEvents(graph);

        setTimeout(() => showLoading(false), 500);
        console.log('UI初始化完成！');
        showToast('欢迎使用北华大学导览系统！点击地图上的地点开始探索', 'info');

    } catch (error) {
        console.error('初始化失败:', error);
        showToast('系统初始化失败，请刷新页面重试', 'error');
        showLoading(false);
    }
});

// 显示/隐藏加载指示器
function showLoading(show) {
    const indicator = document.getElementById('loadingIndicator');
    if (indicator) indicator.classList.toggle('hidden', !show);
}

// 显示提示消息
function showToast(message, type = 'info') {
    const toast = document.getElementById('errorToast');
    if (!toast) return;

    toast.textContent = message;
    toast.className = `error-toast ${type}`;
    toast.classList.remove('hidden');

    setTimeout(() => toast.classList.add('hidden'), type === 'error' ? 5000 : 3000);
}

// 画布尺寸自适应（修复版）
function resizeCanvas() {
    const container = canvas.parentElement;
    const rect = container.getBoundingClientRect();

    // 计算可用空间（考虑padding和边距）
    const styles = window.getComputedStyle(container);
    const paddingLeft = parseFloat(styles.paddingLeft) || 0;
    const paddingRight = parseFloat(styles.paddingRight) || 0;
    const paddingTop = parseFloat(styles.paddingTop) || 0;
    const paddingBottom = parseFloat(styles.paddingBottom) || 0;

    const availableWidth = rect.width - paddingLeft - paddingRight - 20;
    const availableHeight = Math.min(650, window.innerHeight * 0.65) - paddingTop - paddingBottom - 20;

    // 设置最小尺寸
    canvas.width = Math.max(400, Math.floor(availableWidth));
    canvas.height = Math.max(450, Math.floor(availableHeight));

    console.log(`Canvas resized to: ${canvas.width}x${canvas.height}`);
}

// 计算坐标缩放比例（核心修复）
function calculateScale() {
    if (!window.sceneryGraph) return;

    const spots = window.sceneryGraph.getAllVertices();
    if (!spots || !spots.length) return;

    // 计算边界（包含内边距）
    const padding = 80; // 景点周围留白
    const minX = Math.min(...spots.map(s => s.x)) - padding;
    const maxX = Math.max(...spots.map(s => s.x)) + padding;
    const minY = Math.min(...spots.map(s => s.y)) - padding;
    const maxY = Math.max(...spots.map(s => s.y)) + padding;

    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;

    // 计算最大可用空间（留出10%边距）
    const marginX = canvas.width * 0.05;
    const marginY = canvas.height * 0.05;

    // 计算缩放比例（使用Math.min确保内容完整显示）
    scale = Math.min(
        (canvas.width - marginX * 2) / rangeX,
        (canvas.height - marginY * 2) / rangeY
    );

    // 限制缩放范围（避免过大或过小）
    scale = Math.max(0.5, Math.min(scale, 2.5));

    // 计算偏移量使地图居中
    const scaledWidth = (maxX - minX) * scale;
    const scaledHeight = (maxY - minY) * scale;

    offsetX = (canvas.width - scaledWidth) / 2 - minX * scale;
    offsetY = (canvas.height - scaledHeight) / 2 - minY * scale;

    console.log(`Scale: ${scale.toFixed(2)}, Offset: (${offsetX.toFixed(0)}, ${offsetY.toFixed(0)})`);
}

// 坐标转换函数
function transformCoordinates(spot) {
    return {
        x: spot.x * scale + offsetX,
        y: spot.y * scale + offsetY
    };
}

// 渲染景点列表
function renderSpotList(spots) {
    const listContainer = document.getElementById('spotList');
    if (!listContainer) return;

    listContainer.innerHTML = '';

    spots.sort((a, b) => a.name.localeCompare(b.name)).forEach(spot => {
        const item = document.createElement('div');
        item.className = 'spot-item';
        item.textContent = spot.name;
        item.dataset.id = spot.id;

        item.addEventListener('click', () => {
            selectSpot(spot);
        });

        listContainer.appendChild(item);
    });
}

// 渲染路径选择器
function renderPathSelectors(spots) {
    const startSelect = document.getElementById('startSelect');
    const endSelect = document.getElementById('endSelect');
    if (!startSelect || !endSelect) return;

    startSelect.innerHTML = '<option value="">选择起点</option>';
    endSelect.innerHTML = '<option value="">选择终点</option>';

    spots.sort((a, b) => a.name.localeCompare(b.name)).forEach(spot => {
        startSelect.add(new Option(spot.name, spot.id));
        endSelect.add(new Option(spot.name, spot.id));
    });
}

// 绘制地图
function drawMap(graph) {
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制背景
    ctx.fillStyle = '#f8fdf8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制网格
    drawGrid();

    // 绘制所有路径
    drawAllPaths(graph);

    // 绘制所有景点
    drawAllSpots(graph);
}

// 绘制网格（优化版）
function drawGrid() {
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;

    const gridSize = 50 * scale;
    const startX = (offsetX % gridSize + gridSize) % gridSize;
    const startY = (offsetY % gridSize + gridSize) % gridSize;

    for (let x = startX; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = startY; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// 绘制所有路径
function drawAllPaths(graph) {
    const drawnPairs = new Set();

    graph.adjacencyList.forEach((edges, fromId) => {
        edges.forEach(edge => {
            const pairKey = [fromId, edge.vertex].sort().join('-');
            if (!drawnPairs.has(pairKey)) {
                drawnPairs.add(pairKey);

                const from = graph.getVertex(fromId);
                const to = graph.getVertex(edge.vertex);

                const isHighlighted = highlightedPath.includes(fromId) &&
                    highlightedPath.includes(edge.vertex) &&
                    Math.abs(highlightedPath.indexOf(fromId) -
                        highlightedPath.indexOf(edge.vertex)) === 1;

                drawPath(from, to, edge, isHighlighted);
            }
        });
    });
}

// 绘制单条路径（修复标签位置）
function drawPath(from, to, edge, isHighlighted = false) {
    const fromPos = transformCoordinates(from);
    const toPos = transformCoordinates(to);

    ctx.beginPath();
    ctx.moveTo(fromPos.x, fromPos.y);
    ctx.lineTo(toPos.x, toPos.y);

    ctx.strokeStyle = isHighlighted ? COLORS.pathHighlight : COLORS.path;
    ctx.lineWidth = isHighlighted ? 4 : 2;
    ctx.globalAlpha = isHighlighted ? 1 : 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 智能标签位置：避免重叠
    const midX = (fromPos.x + toPos.x) / 2;
    const midY = (fromPos.y + toPos.y) / 2;
    const angle = Math.atan2(toPos.y - fromPos.y, toPos.x - fromPos.x);

    // 标签偏移量
    const labelOffset = 15 * scale;
    const labelX = midX - Math.sin(angle) * labelOffset;
    const labelY = midY + Math.cos(angle) * labelOffset;

    // 背景
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.fillRect(labelX - 25 * scale, labelY - 8 * scale, 50 * scale, 16 * scale);

    // 文字
    ctx.fillStyle = COLORS.text;
    ctx.font = `${Math.max(9, 11 * scale)}px Microsoft YaHei`;
    ctx.textAlign = 'center';
    ctx.fillText(`${edge.weight}m`, labelX, labelY + 3 * scale);
}

// 绘制所有景点
function drawAllSpots(graph) {
    const vertices = graph.getAllVertices();
    vertices.forEach(spot => {
        const isStart = spot.id === selectedStart;
        const isEnd = spot.id === selectedEnd;
        const isHighlighted = highlightedPath.includes(spot.id);

        drawSpot(spot, isStart, isEnd, isHighlighted);
    });
}

// 绘制单个景点（优化版）
function drawSpot(spot, isStart = false, isEnd = false, isHighlighted = false) {
    const pos = transformCoordinates(spot);
    const baseRadius = isHighlighted ? 18 : 15;
    const radius = baseRadius * scale * 0.8;

    // 绘制外圈（带阴影效果）
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fill();

    // 绘制主圆
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);

    // 设置颜色
    if (isStart) {
        ctx.fillStyle = COLORS.spotStart;
    } else if (isEnd) {
        ctx.fillStyle = COLORS.spotEnd;
    } else if (isHighlighted) {
        ctx.fillStyle = COLORS.spotSelected;
    } else {
        ctx.fillStyle = COLORS.spot;
    }

    ctx.fill();

    // 绘制边框
    ctx.strokeStyle = 'white';
    ctx.lineWidth = Math.max(2, 3 * scale * 0.8);
    ctx.stroke();

    // 绘制名称（智能位置）
    ctx.fillStyle = COLORS.text;
    ctx.font = `${Math.max(10, 13 * scale)}px Microsoft YaHei`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    // 名称位置：根据景点在画布中的位置决定上下
    const nameOffset = radius + 8 * scale;
    const textY = pos.y > canvas.height / 2 ? pos.y - nameOffset : pos.y + nameOffset + 20 * scale;
    ctx.fillText(spot.name, pos.x, textY);

    // 绘制类型图标
    const typeIcons = {
        nature: '🌲',
        culture: '🏛️',
        viewpoint: '📷',
        service: '🏢'
    };

    ctx.font = `${Math.max(12, 16 * scale)}px Arial`;
    ctx.textBaseline = 'middle';
    ctx.fillText(typeIcons[spot.type] || '📍', pos.x, pos.y);
}

// 绑定事件
function bindEvents(graph) {
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('mousemove', handleCanvasHover);
    canvas.addEventListener('mouseleave', () => canvas.style.cursor = 'default');

    // 键盘快捷键
    document.addEventListener('keydown', (e) => {
        if (e.key === 'r' || e.key === 'R') {
            resetSelection();
            drawMap(graph);
        } else if (e.key === 'p' || e.key === 'P') {
            calculatePath(graph);
        }
    });

    // 按钮事件
    document.getElementById('resetBtn')?.addEventListener('click', () => {
        resetSelection();
        drawMap(graph);
    });

    document.getElementById('pathBtn')?.addEventListener('click', () => {
        calculatePath(graph);
    });

    // 选择器变化事件
    document.getElementById('startSelect')?.addEventListener('change', (e) => {
        selectedStart = e.target.value;
        drawMap(graph);
    });

    document.getElementById('endSelect')?.addEventListener('change', (e) => {
        selectedEnd = e.target.value;
        drawMap(graph);
    });
}

// 处理画布点击
function handleCanvasClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const spot = findSpotAtPosition(x, y);
    if (spot) {
        selectSpot(spot);

        // 自动设置为起点/终点
        if (!selectedStart) {
            selectedStart = spot.id;
            const startSelect = document.getElementById('startSelect');
            if (startSelect) startSelect.value = spot.id;
        } else if (!selectedEnd && spot.id !== selectedStart) {
            selectedEnd = spot.id;
            const endSelect = document.getElementById('endSelect');
            if (endSelect) endSelect.value = spot.id;
        }

        drawMap(window.sceneryGraph);
    }
}

// 处理鼠标悬停
function handleCanvasHover(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const spot = findSpotAtPosition(x, y);
    canvas.style.cursor = spot ? 'pointer' : 'default';
}

// 查找指定位置的景点
function findSpotAtPosition(x, y) {
    if (!window.sceneryGraph) return null;

    const spots = window.sceneryGraph.getAllVertices();
    const threshold = Math.max(20, 25 * scale); // 动态阈值

    for (let spot of spots) {
        const pos = transformCoordinates(spot);
        const distance = Math.sqrt(Math.pow(x - pos.x, 2) + Math.pow(y - pos.y, 2));
        if (distance <= threshold) {
            return spot;
        }
    }
    return null;
}

// 选择景点
function selectSpot(spot) {
    selectedSpot = spot;

    const detailsContainer = document.getElementById('spotDetails');
    if (!detailsContainer) return;

    const imgUrl = spot.image || `https://via.placeholder.com/400x150?text=${encodeURIComponent(spot.name)}`;

    detailsContainer.innerHTML = `
        <img src="${imgUrl}" alt="${spot.name}" onerror="this.src='https://via.placeholder.com/400x150?text=${encodeURIComponent(spot.name)}'">
        <h4>${spot.name}</h4>
        <p><strong>类型：</strong>${getTypeLabel(spot.type)}</p>
        <p><strong>评分：</strong>⭐ ${spot.rating}/5.0</p>
        <p>${spot.description}</p>
    `;

    // 高亮列表项
    document.querySelectorAll('.spot-item').forEach(item => {
        item.classList.toggle('active', item.dataset.id === spot.id);
    });
}

// 计算路径
function calculatePath(graph) {
    if (!selectedStart || !selectedEnd) {
        showToast('请先选择起点和终点！', 'error');
        return;
    }

    if (selectedStart === selectedEnd) {
        showToast('起点和终点不能相同！', 'error');
        return;
    }

    showLoading(true);

    setTimeout(() => {
        const result = graph.findShortestPath(selectedStart, selectedEnd);

        if (!result) {
            showToast('无法找到路径，请检查选择！', 'error');
            showLoading(false);
            return;
        }

        highlightedPath = result.path;
        drawMap(graph);
        displayPathInfo(result, graph);
        showLoading(false);

        showToast('路径规划成功！', 'info');
    }, 300);
}

// 显示路径信息
function displayPathInfo(result, graph) {
    const pathInfo = document.getElementById('pathInfo');
    const pathSteps = document.getElementById('pathSteps');
    const totalDistance = document.getElementById('totalDistance');

    if (!pathInfo || !pathSteps || !totalDistance) return;

    pathInfo.classList.remove('hidden');

    let stepsHTML = '';
    result.path.forEach((spotId, index) => {
        const spot = graph.getVertex(spotId);
        const icon = index === 0 ? '📍' : (index === result.path.length - 1 ? '🏁' : '➡️');
        stepsHTML += `<div style="margin-bottom: 8px; display: flex; align-items: center; gap: 8px;">
            <span style="flex-shrink: 0;">${icon}</span>
            <span style="flex: 1;">${spot.name}</span>
        </div>`;
    });

    pathSteps.innerHTML = stepsHTML;
    totalDistance.innerHTML = `
        <strong>总距离：</strong>${result.distance.toFixed(0)} 米 | 
        <strong>预计时间：</strong>${result.time} 分钟
    `;
}

// 重置选择
function resetSelection() {
    selectedStart = null;
    selectedEnd = null;
    highlightedPath = [];
    selectedSpot = null;

    const startSelect = document.getElementById('startSelect');
    const endSelect = document.getElementById('endSelect');
    const pathInfo = document.getElementById('pathInfo');
    const details = document.getElementById('spotDetails');

    if (startSelect) startSelect.value = '';
    if (endSelect) endSelect.value = '';
    if (pathInfo) pathInfo.classList.add('hidden');
    if (details) {
        details.innerHTML = `<p class="placeholder">点击地图上的景点查看详情</p>`;
    }

    document.querySelectorAll('.spot-item').forEach(item => {
        item.classList.remove('active');
    });
}

// 获取类型标签
function getTypeLabel(type) {
    const labels = {
        nature: '自然景观',
        culture: '文化古迹',
        viewpoint: '观景台',
        service: '服务设施'
    };
    return labels[type] || '其他';
}

// 窗口调整（防抖）
window.addEventListener('resize', () => {
    clearTimeout(window.resizeTimeout);
    window.resizeTimeout = setTimeout(() => {
        if (window.sceneryGraph) {
            resizeCanvas();
            calculateScale();
            drawMap(window.sceneryGraph);
        }
    }, 250);
});