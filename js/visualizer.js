/**
 * Module de visualisation avec D3.js
 * Gère le rendu graphique du réseau bayésien avec des effets visuels avancés
 */

class Visualizer {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = d3.select(containerId);
        this.svg = null;
        this.g = null;
        this.simulation = null;
        this.nodes = [];
        this.links = [];
        this.selectedNode = null;
        this.listeners = new Map();

        // Configuration (utilise AppConfig si disponible)
        const defaultConfig = window.AppConfig ? window.AppConfig.visualization : {};

        this.config = {
            width: 800,
            height: 600,
            nodeRadius: defaultConfig.nodes?.radiusDefault || 40,
            nodeRadiusRange: [30, 60],
            linkDistance: defaultConfig.simulation?.linkDistance || 150,
            chargeStrength: defaultConfig.simulation?.chargeStrength || -400,
            collideRadius: defaultConfig.simulation?.collideRadius || 60,
            colors: defaultConfig.colors || {
                risk_factor: '#3b82f6',
                intermediate: '#ef4444',
                outcome: '#10b981',
                biomarker: '#f59e0b',
                default: '#6b7280'
            },
            animation: {
                duration: defaultConfig.nodes?.transitionDuration || 200,
                easing: d3.easeQuadInOut
            }
        };

        this.zoom = null;
        this.transform = d3.zoomIdentity;

        this._initializeVisualization();
    }

    /**
     * Initialise la visualisation D3
     */
    _initializeVisualization() {
        // Nettoyer le container existant
        this.container.selectAll('*').remove();

        // Obtenir les dimensions du container
        const containerRect = this.container.node().getBoundingClientRect();
        this.config.width = containerRect.width;
        this.config.height = containerRect.height;

        // Créer le SVG principal
        this.svg = this.container
            .append('svg')
            .attr('width', this.config.width)
            .attr('height', this.config.height)
            .style('background', 'transparent');

        // Définir les marqueurs pour les flèches
        this._createArrowMarkers();

        // Créer les gradients
        this._createGradients();

        // Créer les filtres pour les effets
        this._createFilters();

        // Groupe principal avec transformation
        this.g = this.svg.append('g').attr('class', 'main-group');

        // Configurer le zoom
        this._setupZoom();

        // Créer les groupes pour les différents éléments
        this.g.append('g').attr('class', 'links');
        this.g.append('g').attr('class', 'nodes');
        this.g.append('g').attr('class', 'labels');

        // Initialiser la simulation de force
        this._initializeSimulation();
    }

    /**
     * Dessine le réseau complet
     * @param {Object} network - Données du réseau {nodes: Map, edges: Map}
     */
    drawNetwork(network) {
        this.nodes = Array.from(network.nodes.values()).map(node => ({
            ...node,
            x: node.position.x,
            y: node.position.y,
            fx: node.position.x,  // Fixer la position X
            fy: node.position.y   // Fixer la position Y
        }));

        this.links = Array.from(network.edges.values()).map(edge => ({
            ...edge,
            source: edge.from,
            target: edge.to
        }));

        this._updateVisualization();

        // Arrêter la simulation après un court délai
        setTimeout(() => {
            this.simulation.stop();
            // Fixer définitivement toutes les positions
            this.nodes.forEach(node => {
                node.fx = node.x;
                node.fy = node.y;
            });
        }, 1000);
    }

    /**
     * Ajoute un nouveau nœud à la visualisation
     * @param {Object} node - Données du nœud
     */
    drawNode(node) {
        const visualNode = {
            ...node,
            x: node.position.x,
            y: node.position.y,
            fx: null,
            fy: null
        };

        this.nodes.push(visualNode);
        this._updateVisualization();
    }

    /**
     * Supprime un nœud de la visualisation
     * @param {string} nodeId - ID du nœud à supprimer
     */
    removeNode(nodeId) {
        this.nodes = this.nodes.filter(node => node.id !== nodeId);
        this.links = this.links.filter(link =>
            link.source.id !== nodeId && link.target.id !== nodeId
        );
        this._updateVisualization();
    }

    /**
     * Ajoute une nouvelle arête à la visualisation
     * @param {Object} edge - Données de l'arête
     */
    drawEdge(edge) {
        const visualEdge = {
            ...edge,
            source: edge.from,
            target: edge.to
        };

        this.links.push(visualEdge);
        this._updateVisualization();
    }

    /**
     * Supprime une arête de la visualisation
     * @param {string} edgeId - ID de l'arête à supprimer
     */
    removeEdge(edgeId) {
        this.links = this.links.filter(link => link.id !== edgeId);
        this._updateVisualization();
    }

    /**
     * Met à jour l'apparence d'un nœud
     * @param {string} nodeId - ID du nœud
     * @param {Array|string} data - Nouvelles croyances ou état
     */
    updateNodeAppearance(nodeId, data) {
        const node = this.nodes.find(n => n.id === nodeId);
        if (!node) return;

        if (Array.isArray(data)) {
            // Données de croyances
            node.beliefs = data;
            const maxProb = Math.max(...data);
            node.confidence = maxProb;
        } else if (data === 'evidence') {
            // Marquer comme évidence
            node.hasEvidence = true;
        }

        // Mettre à jour l'affichage
        this._updateNodeVisuals();
    }

    /**
     * Sélectionne un nœud
     * @param {string} nodeId - ID du nœud à sélectionner
     */
    selectNode(nodeId) {
        this.selectedNode = nodeId;
        this._updateNodeVisuals();
        this._emit('nodeSelected', { nodeId });
    }

    /**
     * Désélectionne tous les nœuds
     */
    deselectAll() {
        this.selectedNode = null;
        this._updateNodeVisuals();
    }

    /**
     * Applique un layout hiérarchique
     */
    applyHierarchicalLayout() {
        const levels = this._calculateNodeLevels();
        const levelHeight = this.config.height / (levels.length + 1);

        levels.forEach((levelNodes, levelIndex) => {
            const levelWidth = this.config.width / (levelNodes.length + 1);
            levelNodes.forEach((node, nodeIndex) => {
                const x = (nodeIndex + 1) * levelWidth;
                const y = (levelIndex + 1) * levelHeight;
                node.x = x;
                node.y = y;
                node.fx = x;
                node.fy = y;
            });
        });

        // Mettre à jour les positions visuelles directement sans simulation
        this._updatePositions();

        // Forcer la mise à jour visuelle
        this.g.selectAll('.node')
            .attr('transform', d => `translate(${d.x},${d.y})`);

        this.g.selectAll('.label')
            .attr('x', d => d.x)
            .attr('y', d => d.y);

        // Redessiner les liens
        this._updateLinks();
    }

    /**
     * Applique un layout dirigé par les forces
     */
    applyForceDirectedLayout() {
        // Libérer temporairement les nœuds
        this.nodes.forEach(node => {
            node.fx = null;
            node.fy = null;
        });

        // Démarrer brièvement la simulation
        this.simulation.alpha(0.5).restart();

        // Arrêter et fixer après stabilisation
        setTimeout(() => {
            this.simulation.stop();
            this.nodes.forEach(node => {
                node.fx = node.x;
                node.fy = node.y;
            });
        }, 2000);
    }

    /**
     * Centre la vue sur tous les nœuds
     */
    fitToScreen() {
        if (this.nodes.length === 0) return;

        const bounds = this._calculateBounds();
        const width = bounds.maxX - bounds.minX;
        const height = bounds.maxY - bounds.minY;

        const scale = Math.min(
            this.config.width / (width + 100),
            this.config.height / (height + 100),
            2
        );

        const centerX = (bounds.minX + bounds.maxX) / 2;
        const centerY = (bounds.minY + bounds.maxY) / 2;

        const transform = d3.zoomIdentity
            .translate(this.config.width / 2, this.config.height / 2)
            .scale(scale)
            .translate(-centerX, -centerY);

        this.svg.transition()
            .duration(this.config.animation.duration)
            .call(this.zoom.transform, transform);
    }

    /**
     * Zoome avant
     */
    zoomIn() {
        this.svg.transition()
            .duration(200)
            .call(this.zoom.scaleBy, 1.2);
    }

    /**
     * Zoome arrière
     */
    zoomOut() {
        this.svg.transition()
            .duration(200)
            .call(this.zoom.scaleBy, 0.8);
    }

    /**
     * Remet le zoom à 1
     */
    resetZoom() {
        this.svg.transition()
            .duration(this.config.animation.duration)
            .call(this.zoom.transform, d3.zoomIdentity);
    }

    /**
     * Active ou désactive le mode glisser-déposer
     * @param {boolean} enabled - État du glisser-déposer
     */
    enableDragDrop(enabled = true) {
        if (enabled) {
            this.g.selectAll('.node')
                .call(d3.drag()
                    .on('start', this._dragStarted.bind(this))
                    .on('drag', this._dragged.bind(this))
                    .on('end', this._dragEnded.bind(this))
                );
        } else {
            this.g.selectAll('.node').on('.drag', null);
        }
    }

    /**
     * Exporte la visualisation en SVG
     * @returns {string} Code SVG
     */
    exportSVG() {
        const svgNode = this.svg.node();
        const serializer = new XMLSerializer();
        return serializer.serializeToString(svgNode);
    }

    /**
     * Exporte la visualisation en PNG
     * @param {Function} callback - Fonction appelée avec le data URL
     */
    exportPNG(callback) {
        const svgString = this.exportSVG();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();

        canvas.width = this.config.width;
        canvas.height = this.config.height;

        img.onload = function() {
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            callback(canvas.toDataURL('image/png'));
        };

        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        img.src = url;
    }

    /**
     * Redimensionne la visualisation
     */
    resize() {
        const containerRect = this.container.node().getBoundingClientRect();
        this.config.width = containerRect.width;
        this.config.height = containerRect.height;

        this.svg
            .attr('width', this.config.width)
            .attr('height', this.config.height);

        this.simulation
            .force('center', d3.forceCenter(this.config.width / 2, this.config.height / 2));
    }

    // Gestionnaires d'événements
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    _emit(event, data) {
        if (this.listeners.has(event)) {
            this.listeners.get(event).forEach(callback => callback(data));
        }
    }

    // Méthodes privées

    /**
     * Met à jour la visualisation complète
     */
    _updateVisualization() {
        this._updateSimulation();
        this._updateLinks();
        this._updateNodes();
        this._updateLabels();
    }

    /**
     * Met à jour la simulation de forces
     */
    _updateSimulation() {
        // Ne mettre à jour que si nécessaire, sans redémarrer
        this.simulation
            .nodes(this.nodes)
            .force('link', d3.forceLink(this.links).id(d => d.id).distance(this.config.linkDistance));

        // Ne redémarrer que pour les layouts, pas pour les mises à jour normales
        // this.simulation.alpha(0.3).restart();
    }

    /**
     * Met à jour les liens
     */
    _updateLinks() {
        const linkSelection = this.g.select('.links')
            .selectAll('.link')
            .data(this.links, d => d.id);

        // Supprimer les liens obsolètes
        linkSelection.exit()
            .transition()
            .duration(this.config.animation.duration)
            .style('opacity', 0)
            .remove();

        // Ajouter les nouveaux liens
        const linkEnter = linkSelection.enter()
            .append('path')
            .attr('class', 'link bayesian-edge')
            .style('opacity', 0);

        // Mettre à jour tous les liens
        linkSelection.merge(linkEnter)
            .transition()
            .duration(this.config.animation.duration)
            .style('opacity', 1)
            .attr('stroke', '#64748b')
            .attr('stroke-width', 2)
            .attr('fill', 'none')
            .attr('marker-end', 'url(#arrowhead)');
    }

    /**
     * Met à jour les nœuds
     */
    _updateNodes() {
        const nodeSelection = this.g.select('.nodes')
            .selectAll('.node')
            .data(this.nodes, d => d.id);

        // Supprimer les nœuds obsolètes
        nodeSelection.exit()
            .transition()
            .duration(this.config.animation.duration)
            .attr('transform', 'scale(0)')
            .style('opacity', 0)
            .remove();

        // Ajouter les nouveaux nœuds
        const nodeEnter = nodeSelection.enter()
            .append('g')
            .attr('class', 'node bayesian-node')
            .style('opacity', 0)
            .attr('transform', 'scale(0)')
            .style('pointer-events', 'all')
            .style('cursor', 'pointer')
            .on('click', (event, d) => {
                event.stopPropagation();
                this.selectNode(d.id);
                this._emit('nodeClick', { nodeId: d.id, node: d, event });
            })
            .on('contextmenu', (event, d) => {
                event.preventDefault();
                event.stopPropagation();
                this._emit('nodeRightClick', { nodeId: d.id, node: d, event });
            })
            .on('dblclick', (event, d) => {
                event.stopPropagation();
                this._emit('nodeDoubleClick', { nodeId: d.id, node: d, event });
            })
            // Retirer complètement les événements de hover qui peuvent causer des problèmes

        // Ajouter les formes des nœuds
        nodeEnter.append('circle')
            .attr('class', 'node-shape')
            .attr('r', this.config.nodeRadius);

        // Ajouter les anneaux de probabilité
        nodeEnter.append('circle')
            .attr('class', 'probability-ring')
            .attr('r', this.config.nodeRadius + 5)
            .attr('fill', 'none')
            .attr('stroke-width', 3)
            .style('opacity', 0);

        // Mettre à jour tous les nœuds
        const nodeUpdate = nodeSelection.merge(nodeEnter);

        nodeUpdate
            .transition()
            .duration(this.config.animation.duration)
            .style('opacity', 1)
            .attr('transform', 'scale(1)');

        this._updateNodeVisuals();

        // Activer le glisser-déposer
        this.enableDragDrop(true);
    }

    /**
     * Met à jour l'apparence visuelle des nœuds
     */
    _updateNodeVisuals() {
        const nodes = this.g.selectAll('.node');

        nodes.select('.node-shape')
            .transition()
            .duration(this.config.animation.duration)
            .attr('fill', d => {
                if (d.beliefs) {
                    const maxProb = Math.max(...d.beliefs);
                    const baseColor = this.config.colors[d.type] || this.config.colors.default;
                    return this._adjustColorBrightness(baseColor, maxProb);
                }
                return this.config.colors[d.type] || this.config.colors.default;
            })
            .attr('stroke', d => {
                if (d.id === this.selectedNode) return '#3b82f6';
                if (d.hasEvidence) return '#f59e0b';
                return 'none';
            })
            .attr('stroke-width', d => {
                if (d.id === this.selectedNode || d.hasEvidence) return 3;
                return 0;
            })
            .attr('stroke-dasharray', d => d.hasEvidence ? '5,5' : 'none')
            .attr('filter', d => {
                if (d.id === this.selectedNode) return 'url(#glow)';
                return 'none';
            });

        // Mettre à jour les anneaux de probabilité
        nodes.select('.probability-ring')
            .style('opacity', d => d.beliefs ? 0.6 : 0)
            .attr('stroke', d => {
                if (d.beliefs) {
                    const maxProb = Math.max(...d.beliefs);
                    return maxProb > 0.7 ? '#10b981' : maxProb > 0.4 ? '#f59e0b' : '#ef4444';
                }
                return 'none';
            });
    }

    /**
     * Met à jour les étiquettes
     */
    _updateLabels() {
        const labelSelection = this.g.select('.labels')
            .selectAll('.label')
            .data(this.nodes, d => d.id);

        // Supprimer les étiquettes obsolètes
        labelSelection.exit().remove();

        // Ajouter les nouvelles étiquettes
        const labelEnter = labelSelection.enter()
            .append('text')
            .attr('class', 'label node-label')
            .attr('text-anchor', 'middle')
            .attr('dy', '.35em')
            .style('font-size', '12px')
            .style('font-weight', '600')
            .style('fill', '#1e293b')
            .style('pointer-events', 'none');

        // Mettre à jour toutes les étiquettes
        labelSelection.merge(labelEnter)
            .text(d => d.name)
            .attr('font-size', d => {
                const baseSize = 12;
                if (d.beliefs) {
                    const maxProb = Math.max(...d.beliefs);
                    return `${baseSize + maxProb * 4}px`;
                }
                return `${baseSize}px`;
            });
    }

    /**
     * Crée les marqueurs de flèches
     */
    _createArrowMarkers() {
        const defs = this.svg.append('defs');

        defs.append('marker')
            .attr('id', 'arrowhead')
            .attr('viewBox', '0 -5 10 10')
            .attr('refX', 8)
            .attr('refY', 0)
            .attr('markerWidth', 6)
            .attr('markerHeight', 6)
            .attr('orient', 'auto')
            .append('path')
            .attr('d', 'M0,-5L10,0L0,5')
            .attr('fill', '#64748b');
    }

    /**
     * Crée les gradients
     */
    _createGradients() {
        const defs = this.svg.select('defs');

        // Gradient pour les nœuds actifs
        const gradient = defs.append('radialGradient')
            .attr('id', 'nodeGradient')
            .attr('cx', '30%')
            .attr('cy', '30%');

        gradient.append('stop')
            .attr('offset', '0%')
            .attr('stop-color', '#ffffff')
            .attr('stop-opacity', 0.3);

        gradient.append('stop')
            .attr('offset', '100%')
            .attr('stop-color', '#000000')
            .attr('stop-opacity', 0.1);
    }

    /**
     * Crée les filtres pour les effets
     */
    _createFilters() {
        const defs = this.svg.select('defs');

        // Filtre de brillance pour les nœuds sélectionnés
        const glowFilter = defs.append('filter')
            .attr('id', 'glow')
            .attr('x', '-50%')
            .attr('y', '-50%')
            .attr('width', '200%')
            .attr('height', '200%');

        glowFilter.append('feGaussianBlur')
            .attr('stdDeviation', 3)
            .attr('result', 'coloredBlur');

        const feMerge = glowFilter.append('feMerge');
        feMerge.append('feMergeNode').attr('in', 'coloredBlur');
        feMerge.append('feMergeNode').attr('in', 'SourceGraphic');
    }

    /**
     * Configure le zoom et le pan
     */
    _setupZoom() {
        this.zoom = d3.zoom()
            .scaleExtent([0.1, 4])
            .on('zoom', (event) => {
                this.transform = event.transform;
                this.g.attr('transform', event.transform);
            });

        this.svg.call(this.zoom);

        // Clic sur le fond pour désélectionner
        this.svg.on('click', () => {
            this.deselectAll();
        });
    }

    /**
     * Initialise la simulation de forces
     */
    _initializeSimulation() {
        this.simulation = d3.forceSimulation()
            .force('link', d3.forceLink().id(d => d.id).distance(this.config.linkDistance).strength(0.5))
            .force('charge', d3.forceManyBody().strength(this.config.chargeStrength))
            .force('center', d3.forceCenter(this.config.width / 2, this.config.height / 2))
            .force('collision', d3.forceCollide().radius(this.config.collideRadius * 1.2))
            .force('x', d3.forceX(this.config.width / 2).strength(0.02))
            .force('y', d3.forceY(this.config.height / 2).strength(0.02))
            .velocityDecay(0.8)  // Très haut frottement
            .alphaDecay(0.05)    // Décroissance rapide
            .alphaMin(0.001)     // Seuil d'arrêt
            .on('tick', () => {
                this._updatePositions();
            })
            .stop();  // Arrêter par défaut, on la démarre manuellement
    }

    /**
     * Met à jour les positions des éléments à chaque tick
     */
    _updatePositions() {
        // Mettre à jour les liens
        this.g.selectAll('.link')
            .attr('d', d => {
                const dx = d.target.x - d.source.x;
                const dy = d.target.y - d.source.y;
                const dr = Math.sqrt(dx * dx + dy * dy);

                // Calculer les points de début et fin en tenant compte du rayon des nœuds
                const sourceRadius = this.config.nodeRadius;
                const targetRadius = this.config.nodeRadius;

                const sourceX = d.source.x + (dx / dr) * sourceRadius;
                const sourceY = d.source.y + (dy / dr) * sourceRadius;
                const targetX = d.target.x - (dx / dr) * targetRadius;
                const targetY = d.target.y - (dy / dr) * targetRadius;

                return `M${sourceX},${sourceY}L${targetX},${targetY}`;
            });

        // Mettre à jour les nœuds
        this.g.selectAll('.node')
            .attr('transform', d => `translate(${d.x},${d.y})`);

        // Mettre à jour les étiquettes
        this.g.selectAll('.label')
            .attr('x', d => d.x)
            .attr('y', d => d.y);
    }

    /**
     * Calcule les niveaux hiérarchiques des nœuds
     * @returns {Array} Niveaux de nœuds
     */
    _calculateNodeLevels() {
        const levels = [];
        const visited = new Set();
        const nodeMap = new Map(this.nodes.map(n => [n.id, n]));

        // Commencer par les nœuds racines
        const rootNodes = this.nodes.filter(node =>
            !this.links.some(link => link.target.id === node.id)
        );

        const processLevel = (currentNodes, level) => {
            if (currentNodes.length === 0) return;

            levels[level] = currentNodes;
            const nextNodes = [];

            currentNodes.forEach(node => {
                visited.add(node.id);
                const children = this.links
                    .filter(link => link.source.id === node.id)
                    .map(link => nodeMap.get(link.target.id))
                    .filter(child => child && !visited.has(child.id));

                nextNodes.push(...children);
            });

            if (nextNodes.length > 0) {
                processLevel([...new Set(nextNodes)], level + 1);
            }
        };

        processLevel(rootNodes, 0);

        // Ajouter les nœuds isolés au niveau 0
        const unvisitedNodes = this.nodes.filter(node => !visited.has(node.id));
        if (unvisitedNodes.length > 0) {
            levels[0] = (levels[0] || []).concat(unvisitedNodes);
        }

        return levels;
    }

    /**
     * Calcule les limites du graphe
     * @returns {Object} Limites {minX, maxX, minY, maxY}
     */
    _calculateBounds() {
        if (this.nodes.length === 0) {
            return { minX: 0, maxX: 0, minY: 0, maxY: 0 };
        }

        const xs = this.nodes.map(n => n.x);
        const ys = this.nodes.map(n => n.y);

        return {
            minX: Math.min(...xs),
            maxX: Math.max(...xs),
            minY: Math.min(...ys),
            maxY: Math.max(...ys)
        };
    }

    /**
     * Ajuste la luminosité d'une couleur
     * @param {string} color - Couleur hexadécimale
     * @param {number} factor - Facteur de luminosité (0-1)
     * @returns {string} Couleur ajustée
     */
    _adjustColorBrightness(color, factor) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * factor * 100);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;

        return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
    }

    // Gestionnaires de glisser-déposer

    _dragStarted(event, d) {
        // Ne PAS redémarrer la simulation
        d.fx = d.x;
        d.fy = d.y;
        // Empêcher le sautillement
        if (event.sourceEvent && event.sourceEvent.target) {
            d3.select(event.sourceEvent.target.parentNode).raise();
        }
        this._emit('dragStart', { nodeId: d.id, node: d });
    }

    _dragged(event, d) {
        // Déplacer directement le nœud sans simulation
        d.fx = event.x;
        d.fy = event.y;
        d.x = event.x;
        d.y = event.y;

        // Mettre à jour la position visuelle immédiatement
        d3.select(event.sourceEvent.target.parentNode)
            .attr('transform', `translate(${d.x},${d.y})`);

        // Mettre à jour les liens connectés
        this._updatePositions();

        this._emit('drag', { nodeId: d.id, node: d });
    }

    _dragEnded(event, d) {
        // Garder la position fixe
        d.fx = d.x;
        d.fy = d.y;

        // Mettre à jour la position dans les données
        d.position = { x: d.x, y: d.y };
        this._emit('dragEnd', { nodeId: d.id, node: d });
    }
}

// Export pour utilisation dans d'autres modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Visualizer;
} else {
    window.Visualizer = Visualizer;
}