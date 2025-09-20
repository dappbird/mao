import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { HashMap } from "../../struct/HashMap";
import { ITimer } from "../../timer/ITimer";
import { ApiUtils } from "../../utils/ApiUtils";
import { NodeUtils } from "./NodeUtils";


/**动态合批图片大小 */
export const DynamicAtlasManager_maxFrameSize = 256;

/**默认标志*/
const PREFAB_FLAG = '~.mytx_1986_prefab_flag.~';
/**资源自动清理间隔 */
const PREFAB_CLEAR_DURACTION = E_TimeConfig.Minute * 5;
/**最少图片面积 */
const MIN_PREFAB_IMG_SIZE = 1;
/**最大的ui面积 */
const MAX_TEXTURE_SIZE = 2048 * 2048 * 4;
/**打印内存变化 */
const PRINT_LOG = false;


/**
 * 处理预制体资源
 */
export abstract class PrefabRefCtrl {

    /**使用了预制体的节点 */
    private static prefabNodeList: cc.Node[] = [];

    /**常驻的prefab */
    private static donotReleasePrefab = new HashMap<string, boolean>();
    /**prefab资源 */
    private static prefabMap = new HashMap<string, cc.Prefab>();
    /**prefab资源使用数量 */
    private static prefabUseCount = new HashMap<string, number>();
    /**prefab资源最近一次使用时间 */
    private static prefabLastUseTime = new HashMap<string, number>();
    /**资源面积 */
    private static prefabImageSize = new HashMap<string, number>();
    /**资源面积id */
    private static prefabT2dListMap = new HashMap<string, string[]>();
    /**图片面积 */
    private static t2dSizeMap = new HashMap<string, number>();
    /**已使用的图片资源 */
    private static t2dUseCountMap = new HashMap<string, number>();
    /**使用的资源面积 */
    private static t2dTotalImgSize = 0;


    /**引用计数变更 */
    private static prefabRefUpdated = false;



    /**
     * 初始化管理
     */
    public static init(): void {
        const sysInstantiate = cc.instantiate;
        const _clone = (cc.instantiate as any)._clone;
        cc.instantiate = (prefab: any) => {
            if (!prefab || ApiUtils.isDestroyed(prefab)) {
                return null;
            }
            const newNode = sysInstantiate(prefab);
            if (newNode && (prefab instanceof cc.Prefab)) {
                newNode[PREFAB_FLAG] = prefab;
                NodeUtils.prefabPreProcess(newNode);
            }
            this.addNewPrefabNode(newNode);
            return newNode;
        };
        (cc.instantiate as any)._clone = _clone;
    }


    /**
     * 添加新的预制体节点
     * @param newNode 
     * @returns 
     */
    private static addNewPrefabNode(newNode: cc.Node): void {
        if (!newNode) {
            return;
        }
        const prefab = newNode[PREFAB_FLAG];
        if (!prefab) {
            return;
        }

        this.prefabNodeList.push(newNode);
        this.addPrefabUseImageSize(newNode);
        this.addPrefabRef(prefab);
    }


    /**
     * 更新使用面积
     * @param node 
     * @returns 
     */
    private static addPrefabUseImageSize(node: cc.Node): void {

        const prefab = node[PREFAB_FLAG];
        if (!prefab) {
            return;
        }

        const k = this.getPrefabKey(prefab);
        let spriteSize = this.prefabImageSize.get(k) || 0;
        if (0 !== spriteSize) {
            return;
        }

        //计算图片面积
        const maxFrameSize = DynamicAtlasManager_maxFrameSize;
        const sps = node.getComponentsInChildren(cc.Sprite);
        let t2dUrlList: string[] = null;

        for (let i = sps.length - 1; i >= 0; i--) {
            const sf = sps[i].spriteFrame;
            if (!sf) {
                continue;
            }
            const t2d = sf.getTexture();
            if (!t2d || (t2d.width <= maxFrameSize && t2d.height <= maxFrameSize)) {
                continue;
            }

            const t2dKey = t2d.nativeUrl;
            if (t2dUrlList && t2dUrlList.indexOf(t2dKey) >= 0) {
                continue;
            }

            t2dUrlList = t2dUrlList || [];
            t2dUrlList.push(t2dKey);

            const size = t2d.width * t2d.height;
            spriteSize += size;

            //检测同样的资源是否会有不一样大小
            const lastSize = this.t2dSizeMap.get(t2dKey) || 0;
            if (lastSize !== 0) {
                if (lastSize === size) {
                    // console.log('texture size same....');
                }
                else {
                    console.error('texture size change....');
                }
            }
            else {
                this.t2dSizeMap.put(t2dKey, size);
            }
        }

        if (t2dUrlList) {
            this.prefabT2dListMap.put(k, t2dUrlList);
        }

        this.prefabImageSize.put(k, spriteSize || MIN_PREFAB_IMG_SIZE); //防止重复计算
    }


    /**
     * 获取预制体key
     * @param p 
     * @returns 
     */
    public static getPrefabKey(p: cc.Prefab): string {
        if (!p || !p.isValid) {
            return null;
        }
        const k = (p as any)._uuid;
        return k;
    }


    /**
     * 添加常驻资源
     * @param p 
     */
    public static addDonotReleasePrefab(p: cc.Prefab): void {
        if (!p || !p.isValid) {
            return;
        }
        this.donotReleasePrefab.put(this.getPrefabKey(p), true);
    }


    /**
     * 更新引用计数
     */
    public static updateRefCount(): void {

        const flag = PREFAB_FLAG;
        const list = this.prefabNodeList;

        for (let i = list.length - 1; i >= 0; i--) {
            const node = list[i];
            if (!node) {
                list.splice(i, 1);
                continue;
            }
            if (!ApiUtils.isDestroyed(node)) {
                continue;
            }

            list.splice(i, 1);

            const prefab = node[flag] as cc.Prefab;
            if (!prefab) {
                continue;
            }

            delete node[flag];
            this.decPrefabRef(prefab);
            this.prefabRefUpdated = true;
        }

        //判定删除
        if (this.t2dTotalImgSize >= MAX_TEXTURE_SIZE) {
            this.clearPrefabRes(true);
        }
        else if (this.prefabRefUpdated) {
            this.clearPrefabRes();
        }
    }


    /**
     * 清除预制体资源
     */
    public static clearPrefabRes(force = false): void {

        const ks = this.prefabLastUseTime.getKeys();
        const vs = this.prefabLastUseTime.getValues();
        const nowTime = ITimer.getFrameTime();

        for (let i = vs.length - 1; i >= 0; i--) {

            if (!force && nowTime - vs[i] < PREFAB_CLEAR_DURACTION) {
                continue;
            }

            const k = ks[i];
            const ref = this.prefabUseCount.get(k) || 0;
            if (ref > 0) {
                continue;
            }

            this.prefabUseCount.remove(k);
            this.prefabLastUseTime.remove(k);
            const p = this.prefabMap.remove(k);
            if (!p) {
                continue;
            }

            //移除使用计数， 释放
            p.decRef();

            const t2dUrlList = this.prefabT2dListMap.get(k);
            if (!t2dUrlList) {
                continue;
            }

            const useMap = this.t2dUseCountMap;
            const sizeMap = this.t2dSizeMap;
            for (let t2dIdx = t2dUrlList.length - 1; t2dIdx >= 0; t2dIdx--) {
                const t2dKey = t2dUrlList[t2dIdx];
                const count = useMap.get(t2dKey);
                if (1 === count) {
                    const size = sizeMap.get(t2dKey) || 0;
                    this.t2dTotalImgSize -= size;
                    useMap.remove(t2dKey);
                    PRINT_LOG && console.log('--- ui图片使用面积：' + (this.t2dTotalImgSize / (2048 * 2048)));
                }
                else if (count > 0) {
                    useMap.put(t2dKey, count - 1);
                }
                else {
                    console.error('t2d use count maybe error.');
                }
            }
        }

        //
        this.prefabRefUpdated = false;
    }


    /**
     * 增加引用
     * @param p 
     */
    private static addPrefabRef(p: cc.Prefab): void {

        if (!p) {
            return;
        }

        const k = this.getPrefabKey(p);
        if (this.donotReleasePrefab.get(k)) {
            return;     //常驻的不参与
        }

        if (!p.isValid) {
            this.prefabLastUseTime.remove(k);
            this.prefabUseCount.remove(k);
            return;
        }

        let useCount = this.prefabUseCount.get(k) || 0;
        if (useCount === 0) {
            p.addRef();
            this.prefabMap.put(k, p);

            //如果图片使用很小，不释放了，加快打开速度
            const spriteSize = this.prefabImageSize.get(k);
            if (spriteSize === MIN_PREFAB_IMG_SIZE) {
                p.addRef();
                useCount++;
            }
            else {
                //统计累计使用到的图片面积
                const t2dUrlList = this.prefabT2dListMap.get(k);
                if (t2dUrlList) {
                    const useMap = this.t2dUseCountMap;
                    const sizeMap = this.t2dSizeMap;
                    for (let t2dIdx = t2dUrlList.length - 1; t2dIdx >= 0; t2dIdx--) {
                        const t2dKey = t2dUrlList[t2dIdx];
                        const count = useMap.get(t2dKey) || 0;
                        if (0 === count) {
                            const size = sizeMap.get(t2dKey) || 0;
                            this.t2dTotalImgSize += size;
                            if (PRINT_LOG) {
                                if (size >= 1024 * 1024) {
                                    console.log('load big image : url = ' + p.name + ', ' + (size / (2048 * 2048)));
                                }
                                console.log('+++ ui图片使用面积：' + (this.t2dTotalImgSize / (2048 * 2048)));
                            }
                        }
                        useMap.put(t2dKey, count + 1);
                    }
                }
            }
        }

        this.prefabUseCount.put(k, useCount + 1);
        this.prefabLastUseTime.put(k, ITimer.getFrameTime());
        this.prefabRefUpdated = true;
    }


    /**
    * 减少引用
    * @param p 
    */
    private static decPrefabRef(p: cc.Prefab): void {
        if (!p) {
            return;
        }

        const k = this.getPrefabKey(p);
        if (this.donotReleasePrefab.get(k)) {
            return;     //常驻的不参与
        }

        if (!p.isValid) {
            this.prefabLastUseTime.remove(k);
            this.prefabUseCount.remove(k);
            return;
        }

        const count = this.prefabUseCount.get(k) || 0;
        if (count <= 0) {
            console.error('prefab addRef decRef maybe error.');
        }
        else {
            this.prefabUseCount.put(k, count - 1);
        }
        this.prefabLastUseTime.put(k, ITimer.getFrameTime());
        this.prefabRefUpdated = true;
    }
}