import { HashMap } from "../struct/HashMap";
import { ITimer } from "../timer/ITimer";


/**
 * 简易资源清理
 */
export class ResCleaner {
    /**使用表 */
    private static readonly useMap = new HashMap<string, any>();


    /**
     * 访问节点
     * @param node 
     * @param map 
     */
    private static visitNode(node: any, map: HashMap<string, any>): void {
        if (!node) {
            return;
        }

        //组件
        const cs = node._components;
        for (let i = 0, len = cs.length; i < len; i++) {
            this.visitComponent(cs[i], map);
        }

        //子节点
        const chs = node._children;
        for (let i = 0, len = chs.length; i < len; i++) {
            this.visitNode(chs[i], map);
        }
    }


    /**
     * 访问资源
     * @param asset 
     * @param map 
     * @returns 
     */
    private static visitAsset(asset: cc.Asset, map: HashMap<string, any>): void {
        // assets generated programmatically or by user (e.g. label texture)  动态合图产生的纹理、字体纹理
        if (asset['_uuid']) {
            map.put(asset['_uuid'], asset['name']);
        }
        else {
            if (asset instanceof cc.SpriteFrame) {
                const SpriteFrame = asset;
                if (SpriteFrame['_original']) {
                    const texture = SpriteFrame['_original']._texture;
                    texture && map.put(texture._uuid, texture['name']);
                }
                else {
                    const texture = SpriteFrame.getTexture();
                    texture && map.put(texture['_uuid'], texture['name']);
                }
            }
        }
    }


    /**
     * 访问组件
     * @param comp 
     * @param map 
     */
    private static visitComponent(comp: cc.Component, map: HashMap<string, any>): void {
        const props = Object.getOwnPropertyNames(comp);
        for (let i = 0, len = props.length; i < len; i++) {
            const k = props[i];
            if (k === 'node' || k === '__eventTargets') {
                continue;
            }

            const v = comp[k];
            if (!v) {
                continue;
            }

            if (v instanceof cc.NodePool) {
                this.visitNodePool(v, map);
                continue;
            }

            if (typeof (v) === 'object') {
                if (Array.isArray(v)) {
                    for (let j = 0, vl = v.length; j < vl; j++) {
                        const val = v[j];
                        if (val instanceof cc.Asset) {
                            this.visitAsset(val, map);
                        }
                    }
                }
                else if (!v.constructor || v.constructor === Object) {
                    const keys = Object.getOwnPropertyNames(v);
                    for (let j = 0, kl = keys.length; j < kl; j++) {
                        const val = v[keys[j]];
                        if (val instanceof cc.Asset) {
                            this.visitAsset(val, map);
                        }
                    }
                }
                else if (v instanceof cc.Asset) {
                    this.visitAsset(v, map);
                }
            }
        }
    }


    /**
     * 缓存池
     * @param nodePool 
     * @param map 
     */
    private static visitNodePool(nodePool: cc.NodePool, map: HashMap<string, any>): void {
        const pool: Node[] = nodePool['_pool'];
        if (pool && pool.length) {
            for (let i = 0, len = pool.length; i < len; i++) {
                this.visitNode(pool[i], map);
            }
        }
    }


    /**
     * 资源清理 
     * @returns 
     */
    public static clean(): void {
        const releaseUnusedAssets = cc.assetManager['releaseUnusedAssets'];
        if (!releaseUnusedAssets) {
            cc.warn('can not find releaseUnusedAssets.');
            return;
        }

        const nodeList = cc.director.getScene().children;

        // 统计场景引用到的资源
        this.useMap.clear();
        for (let i = 0, len = nodeList.length; i < len; i++) {
            this.visitNode(nodeList[i], this.useMap);
        }

        // 不需要处理加载中的资源，引擎在加载中会自动加引用计数
        // 也不需要处理内置资源
        // 场景引用的资源引用加一
        const assetsCache = cc.assetManager.assets;
        const mapKs = this.useMap.getKeys();
        for (let i = 0, len = mapKs.length; i < len; i++) {
            const asset = assetsCache.get(mapKs[i]);
            asset && asset.addRef();
        }

        releaseUnusedAssets.call(cc.assetManager);

        // 恢复资源的引用计数
        for (let i = 0, len = mapKs.length; i < len; i++) {
            const asset = assetsCache.get(mapKs[i]);
            asset && asset.decRef();
        }

        //统计输出
        // const initCount = assetsCache.count;
        ITimer.once(100, this, () => {
            // cc.warn('资源大约释放数量：', initCount - assetsCache.count);
            // 尝试触发GC
            if (cc.sys.platform === cc.sys.WECHAT_GAME) {
                window['wx'].triggerGC && window['wx'].triggerGC();
            }
        });
    }


    /**
     * 输出使用数量
     */
    protected static printUseCount(): void {
        const assetsCache = cc.assetManager.assets;
        const ks = this.useMap.getKeys();
        const vs = this.useMap.getValues();
        for (let i = 0, len = ks.length; i < len; i++) {
            const asset = assetsCache.get(ks[i]);
            cc.log(vs[i], asset ? asset.refCount : 0);
        }
    }
}

// 方便在控制台调用
(window['cc'] as any).ResCleaner = ResCleaner;