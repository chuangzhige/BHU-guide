/**
 * 智慧景区数据管理模块
 * 定义景点、路径数据并初始化图结构
 */

// 景点数据结构
const scenicSpots = [
    {
        id: 'entrance',
        name: '第一教学楼',
        x: 100,
        y: 500,
        type: 'service',
        rating: 4.5
    },
    {
        id: 'lake',
        name: '操场',

        x: 300,
        y: 400,
        image: 'https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=400',
        type: 'nature',
        rating: 4.8
    },
    {
        id: 'temple',
        name: '9公寓',
        description: '始建于唐代的古寺庙，香火鼎盛，建筑古朴典雅',
        x: 500,
        y: 300,
        image: 'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=400',
        type: 'culture',
        rating: 4.6
    },
    {
        id: 'waterfall',
        name: '第二教学楼',
        description: '高达50米的瀑布，水声轰鸣，气势磅礴，夏季最佳观赏期',
        x: 650,
        y: 450,
        image: 'https://images.unsplash.com/photo-1519904981063-b0cf448d479e?w=400',
        type: 'nature',
        rating: 4.9
    },
    {
        id: 'pavilion',
        name: '食堂',
        description: '山顶观景亭，可俯瞰全景区美景，看日出日落绝佳位置',
        x: 750,
        y: 200,
        image: 'https://images.unsplash.com/photo-1528164344705-47542687000d?w=400',
        type: 'viewpoint',
        rating: 5.0
    },
    {
        id: 'garden',
        name: '第三教学楼',
        description: '四季花开不断的主题花园，春季樱花、夏季荷花、秋季菊花、冬季梅花',
        x: 400,
        y: 550,
        image: 'https://images.unsplash.com/photo-1560780550-55b3977e3a3d?w=400',
        type: 'nature',
        rating: 4.4
    }
];

// 路径数据（边，包含距离和步行时间）
const paths = [
    { from: 'entrance', to: 'lake', distance: 300, time: 5 },
    { from: 'entrance', to: 'garden', distance: 200, time: 3 },
    { from: 'lake', to: 'temple', distance: 350, time: 6 },
    { from: 'lake', to: 'garden', distance: 250, time: 4 },
    { from: 'temple', to: 'pavilion', distance: 400, time: 8 },
    { from: 'temple', to: 'waterfall', distance: 300, time: 5 },
    { from: 'waterfall', to: 'pavilion', distance: 500, time: 10 },
    { from: 'garden', to: 'waterfall', distance: 450, time: 7 }
];

// 全局图实例
let sceneryGraph;

// 初始化数据和图结构
function initializeData() {
    console.log('初始化校区数据...');

    sceneryGraph = new WeightedGraph();

    // 添加景点顶点
    scenicSpots.forEach(spot => {
        sceneryGraph.addVertex(spot.id, spot);
    });

    // 添加路径边（双向）
    paths.forEach(path => {
        sceneryGraph.addEdge(path.from, path.to, path.distance, path.time);
        sceneryGraph.addEdge(path.to, path.from, path.distance, path.time);
    });

    console.log(`数据初始化完成！共加载 ${scenicSpots.length} 个地点，${paths.length * 2} 条路径`);

    return { spots: scenicSpots, graph: sceneryGraph };
}

// 计算地图边界（用于调试和优化）
function calculateMapBounds() {
    const padding = 50;
    const bounds = {
        minX: Math.min(...scenicSpots.map(s => s.x)),
        maxX: Math.max(...scenicSpots.map(s => s.x)),
        minY: Math.min(...scenicSpots.map(s => s.y)),
        maxY: Math.max(...scenicSpots.map(s => s.y))
    };

    console.log('地图边界:', bounds);
    console.log('推荐画布尺寸:', {
        width: bounds.maxX + padding * 2,
        height: bounds.maxY + padding * 2
    });

    return bounds;
}