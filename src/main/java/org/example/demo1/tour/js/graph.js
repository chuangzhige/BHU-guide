/**
 * 图数据结构模块
 * 实现邻接表存储的加权图和最短路径算法
 */

class WeightedGraph {
    constructor() {
        this.adjacencyList = new Map();//链接表；存储边关系
        this.vertices = new Map();//顶点表；存储校区相关信息
    }

    // 添加顶点
    addVertex(id, data) {
        if (!this.adjacencyList.has(id)) {
            this.adjacencyList.set(id, []);
            this.vertices.set(id, data);
        }
    }

    // 添加边
    addEdge(v1, v2, distance, time) {
        if (this.adjacencyList.has(v1) && this.adjacencyList.has(v2)) {
            this.adjacencyList.get(v1).push({
                vertex: v2,
                weight: distance,
                time: time
            });
        }
    }

    // 获取顶点数据
    getVertex(id) {
        return this.vertices.get(id);
    }

    // 获取所有顶点
    getAllVertices() {
        return Array.from(this.vertices.values());
    }

    // Dijkstra最短路径算法
    findShortestPath(start, end) {
        if (!this.adjacencyList.has(start) || !this.adjacencyList.has(end)) {
            return null;
        }

        const distances = new Map();
        const previous = new Map();
        const visited = new Set();// 已确定最短路径的顶点集合
        const times = new Map();

        // 初始化
        this.adjacencyList.forEach((_, vertex) => {
            distances.set(vertex, Infinity);
            times.set(vertex, Infinity);
            previous.set(vertex, null);
        });
        distances.set(start, 0);
        times.set(start, 0);
        //  优先队列（数组实现，按距离排序）
        const priorityQueue = [{ vertex: start, distance: 0 }];
        // 排序并取出距离最小的顶点（Dijkstra的核心贪心策略）
        while (priorityQueue.length > 0) {
            priorityQueue.sort((a, b) => a.distance - b.distance);
            const { vertex: current } = priorityQueue.shift();

            if (visited.has(current)) continue;
            visited.add(current);

            if (current === end) break;

            const neighbors = this.adjacencyList.get(current) || [];
            neighbors.forEach(neighbor => {
                // 计算新路径的距离和时间
                const newDistance = distances.get(current) + neighbor.weight;
                const newTime = times.get(current) + neighbor.time;

                if (newDistance < distances.get(neighbor.vertex)) {
                    distances.set(neighbor.vertex, newDistance);
                    times.set(neighbor.vertex, newTime);
                    previous.set(neighbor.vertex, current);

                    priorityQueue.push({
                        vertex: neighbor.vertex,
                        distance: newDistance
                    });
                }
            });
        }

        // 构建路径
        const path = [];
        let current = end;
        while (current !== null) {
            path.unshift(current);
            current = previous.get(current);
        }

        if (path.length === 1 && start !== end) {
            return null;
        }

        return {
            path: path,
            distance: distances.get(end),
            time: times.get(end)
        };
    }

    // 获取周边景点（BFS）
    getNearbySpots(id, depth = 2) {
        const visited = new Set([id]);
        const queue = [{ id, level: 0 }];
        const nearby = [];

        while (queue.length > 0) {
            const { id: currentId, level } = queue.shift();

            if (level >= depth) continue;

            const neighbors = this.adjacencyList.get(currentId) || [];
            neighbors.forEach(neighbor => {
                if (!visited.has(neighbor.vertex)) {
                    visited.add(neighbor.vertex);
                    queue.push({ id: neighbor.vertex, level: level + 1 });
                    nearby.push({
                        spot: this.vertices.get(neighbor.vertex),
                        distance: neighbor.weight,
                        time: neighbor.time
                    });
                }
            });
        }

        return nearby;
    }
}