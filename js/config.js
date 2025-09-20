/**
 * Configuration globale de l'application
 * Ajustez ces paramètres pour optimiser le comportement
 */

const AppConfig = {
    // Configuration de la visualisation
    visualization: {
        // Forces de la simulation
        simulation: {
            linkDistance: 150,          // Distance entre nœuds liés
            linkStrength: 0.5,         // Force des liens (0-1)
            chargeStrength: -400,      // Force de répulsion entre nœuds
            collideRadius: 60,         // Rayon de collision
            centerForceX: 0.02,        // Force vers le centre X
            centerForceY: 0.02,        // Force vers le centre Y
            velocityDecay: 0.6,        // Frottement (0-1, plus haut = plus stable)
            alphaDecay: 0.02,          // Vitesse de stabilisation
            alphaMin: 0.001           // Seuil de stabilisation
        },

        // Apparence des nœuds
        nodes: {
            radiusDefault: 40,         // Rayon par défaut
            radiusHover: 44,          // Rayon au survol
            strokeWidth: 3,           // Épaisseur de la bordure
            strokeWidthSelected: 4,   // Épaisseur si sélectionné
            opacity: 1.0,             // Opacité par défaut
            transitionDuration: 200   // Durée des transitions en ms
        },

        // Apparence des liens
        edges: {
            strokeWidth: 2,           // Épaisseur par défaut
            strokeWidthHover: 3,      // Épaisseur au survol
            opacity: 0.6,             // Opacité par défaut
            arrowSize: 8              // Taille des flèches
        },

        // Couleurs par type de nœud
        colors: {
            risk_factor: '#3b82f6',    // Bleu
            intermediate: '#ef4444',   // Rouge
            outcome: '#10b981',        // Vert
            biomarker: '#f59e0b',      // Orange
            default: '#6b7280',        // Gris
            selected: '#3b82f6',       // Bleu primaire
            evidence: '#f59e0b',       // Orange
            hover: '#6366f1'           // Indigo
        },

        // Comportement des layouts
        layouts: {
            hierarchicalSpacing: 1.2,   // Espacement vertical entre niveaux
            forceIterations: 300,       // Nombre d'itérations pour le layout forcé
            stabilizationTime: 2000,    // Temps de stabilisation en ms
            autoFixPositions: true      // Fixer les positions après layout
        },

        // Zoom et navigation
        zoom: {
            minScale: 0.1,             // Zoom minimum
            maxScale: 4,               // Zoom maximum
            zoomSpeed: 1.2,            // Facteur de zoom par étape
            panSpeed: 1.0,             // Vitesse de déplacement
            smoothTransition: true     // Transitions fluides
        }
    },

    // Configuration de l'inférence
    inference: {
        cacheEnabled: true,            // Activer le cache des calculs
        maxCacheSize: 100,            // Nombre max d'entrées en cache
        precisionDigits: 4,           // Précision des probabilités
        convergenceThreshold: 1e-6,   // Seuil de convergence
        maxIterations: 1000           // Itérations max pour l'inférence
    },

    // Configuration de l'interface
    ui: {
        // Animations
        animations: {
            enabled: true,             // Activer les animations
            duration: 300,            // Durée par défaut en ms
            easing: 'easeInOutQuad'   // Type d'easing
        },

        // Messages toast
        toast: {
            duration: 3000,           // Durée d'affichage en ms
            position: 'top-right',    // Position sur l'écran
            maxToasts: 3              // Nombre max de toasts simultanés
        },

        // Panneaux
        panels: {
            defaultTab: 'properties',  // Onglet par défaut
            sidebarWidth: 350,        // Largeur du panneau latéral
            resizable: false          // Panneaux redimensionnables
        },

        // Raccourcis clavier
        shortcuts: {
            save: 'ctrl+s',           // Sauvegarder
            load: 'ctrl+o',           // Charger
            newNode: 'ctrl+n',        // Nouveau nœud
            runInference: 'ctrl+r',   // Lancer l'inférence
            delete: 'delete',         // Supprimer
            selectAll: 'ctrl+a'       // Sélectionner tout
        }
    },

    // Configuration des données médicales
    medical: {
        // Modèle par défaut
        defaultModel: 'inflammation',  // Modèle à charger au démarrage
        autoLoad: true,               // Charger automatiquement
        loadDelay: 1000,              // Délai de chargement en ms

        // Validation
        validation: {
            minStates: 2,            // Nombre min d'états par nœud
            maxStates: 10,           // Nombre max d'états par nœud
            requireDAG: true,        // Imposer un graphe acyclique
            validateProbabilities: true // Vérifier que les probas somment à 1
        },

        // Analyse
        analysis: {
            sensitivitySteps: 10,     // Nombre d'étapes pour l'analyse de sensibilité
            clinicalCasesEnabled: true, // Activer la validation clinique
            robustnessEnabled: true   // Activer l'analyse de robustesse
        }
    },

    // Configuration des performances
    performance: {
        // Rendu
        rendering: {
            throttle: 16,            // Throttle du rendu en ms (60 FPS)
            batchUpdates: true,      // Grouper les mises à jour
            lazyLoading: false       // Chargement paresseux
        },

        // Limites
        limits: {
            maxNodes: 100,           // Nombre max de nœuds
            maxEdges: 500,          // Nombre max d'arêtes
            maxStatesPerNode: 10     // Nombre max d'états par nœud
        },

        // Optimisations
        optimizations: {
            useWebWorkers: false,    // Utiliser des Web Workers
            useIndexedDB: false,     // Utiliser IndexedDB pour le stockage
            compressExports: false   // Compresser les exports
        }
    },

    // Configuration du développement
    development: {
        debug: false,                // Mode debug
        logLevel: 'info',           // Niveau de log (error, warn, info, debug)
        showPerformanceMetrics: false, // Afficher les métriques de performance
        enableHotReload: false      // Rechargement à chaud
    }
};

// Fonction pour obtenir une configuration
function getConfig(path) {
    const keys = path.split('.');
    let value = AppConfig;

    for (const key of keys) {
        value = value[key];
        if (value === undefined) return undefined;
    }

    return value;
}

// Fonction pour modifier une configuration
function setConfig(path, newValue) {
    const keys = path.split('.');
    let obj = AppConfig;

    for (let i = 0; i < keys.length - 1; i++) {
        obj = obj[keys[i]];
        if (!obj) return false;
    }

    obj[keys[keys.length - 1]] = newValue;
    return true;
}

// Export pour utilisation
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AppConfig, getConfig, setConfig };
} else {
    window.AppConfig = AppConfig;
    window.getConfig = getConfig;
    window.setConfig = setConfig;
}