import { E_GameClientConfig } from "../../game/E_GameClientConfig";
import { BigImage } from "../nodes/BigImage";
import { HashMap } from "../struct/HashMap";
import { ITimer } from "../timer/ITimer";
import { ApiUtils } from "../utils/ApiUtils";
import { StringUtils } from "../utils/StringUtils";
import { Byte } from "./Byte";
import { E_Memory } from "./E_Memory";
import { LocalStorage } from "./LocalStorage";



/**
 * 常用载入方法
 */
export class Loader {

    /**本地存储 */
    private static localStorage = LocalStorage;
    /**图片大小 */
    private static imageSizeMap = new HashMap<string, number[]>();
    /**图集映射表 */
    private static packerImageMap = new HashMap<string, cc.Asset>();

    /**获取资源 */
    public static getRes(url: string, type?: typeof cc.Asset): cc.Asset {
        if (!url) {
            return;
        }

        //已读取过
        let asset = this.packerImageMap.get(url);
        if (asset) {
            if (ApiUtils.isDestroyed(asset)) {
                this.packerImageMap.remove(url);    //不可用就移除
            }
            else {
                return asset;
            }
        }

        if (url.indexOf(ApiUtils.ResURL) === -1) {
            url = ApiUtils.ResURL + url;
        }

        if (!type) {
            let ts = this.getSimpleResType(url);
            url = ts[0];
            type = ts[1];
        }

        asset = cc.resources.get(url, type);
        return asset;
    }

    /**
     * 添加下载到的资源进缓存
     * @param url 
     * @param asset 
     */
    public static addLoadedRes(url: string, asset: any): void {
        this.packerImageMap.put(url, asset);
    }

    /**空回调函数 */
    private static emptyLoadResCallback(): void {
    }

    /**
     * 载入资源
     * @param path 
     * @param type 
     * @param onProgress 
     * @param onComplete 
     */
    public static loadRes<T extends cc.Asset>(path: string, type: typeof cc.Asset, onComplete: (error: Error, assets: T | T[] | any) => void, onProgress?: (finish: number, total: number, item: any) => void): void {
        if (type) {
            if (onProgress) {
                if (onComplete) {
                    cc.resources.load(path, type, onProgress, onComplete);
                }
                else {
                    cc.resources.load(path, type, onProgress, this.emptyLoadResCallback);
                }
            }
            else {
                if (onComplete) {
                    cc.resources.load(path, type, onComplete);
                }
                else {
                    cc.resources.load(path, type);
                }
            }
        }
        else {
            if (onProgress) {
                if (onComplete) {
                    cc.resources.load(path, onProgress, onComplete);
                }
                else {
                    cc.resources.load(path, onProgress, this.emptyLoadResCallback);
                }
            }
            else {
                if (onComplete) {
                    cc.resources.load(path, onComplete);
                }
                else {
                    cc.resources.load(path);
                }
            }
        }
    }

    /**
     * 释放资源
     * @param asset 
     * @param type 
     */
    public static releaseRes(asset?: cc.Asset | string, type?: typeof cc.Asset): void {
        if (asset instanceof cc.Asset) {
            cc.assetManager.releaseAsset(asset);
        }
        else {
            cc.resources.release(asset, type);
        }
    }

    /**清空资源 */
    public static releaseAll(): void {
        cc.assetManager.releaseAll();
    }

    /**加载图片大小信息 */
    public static loadImageSizes(callback: (success: boolean) => void, url = 'uis/imgsizes.bin'): void {
        if (this.imageSizeMap) {
            if (callback) {
                callback(true);
            }
            return;
        }

        this.load(url, (data: any) => {
            if (!data) {
                callback(false);
                return;
            }

            const byte = new Byte(data);
            const sizes = Loader.imageSizeMap = new HashMap<string, number[]>();
            const size = byte.readInt16();

            for (let i = 0; i < size; i++) {
                const w = byte.readInt16();
                const h = byte.readInt16();
                const count = byte.readInt16();
                const sizeInfo = [w, h];

                for (let j = 0; j < count; j++) {
                    let name = byte.readString();
                    if (name === '') {
                        continue;
                    }
                    if (!name.endsWith('.png') && !name.endsWith('.jpg')) {
                        name = name + '.png';
                    }
                    sizes.put(name, sizeInfo);
                }
            }
            callback(true);
        });
    }

    /**获取图片宽高 */
    public static getImageSize(name: string): number[] | undefined {
        if (name && this.imageSizeMap) {
            const idx = name.lastIndexOf('/');
            if (idx >= 0) {
                name = name.substring(idx + 1);
            }
            const sizeInfo = this.imageSizeMap.get(name);
            return sizeInfo;
        }
    }

    /**常见资源标记 */
    private static SIMPLET_RES_FLAG: string[];
    /**常见资源类型 */
    private static SIMPLET_RES_TYPE: Array<typeof cc.Asset>;

    /**初始化常见标记类型 */
    private static initSimpleResTypeFlag(): void {
        const flags = [
            '.plist',
            '.json',
            '.png',
            '.jpg',
            '.mp3',
            '.wav',
            '.png'
        ];
        const types = [
            cc.SpriteAtlas,
            cc.JsonAsset,
            cc.Asset,
            cc.Asset,
            cc.AudioClip,
            cc.AudioClip,
            cc.Texture2D
        ];

        this.SIMPLET_RES_FLAG = flags;
        this.SIMPLET_RES_TYPE = types;
    }

    /**
     * 获取类型和url
     * @param url 
     */
    private static getSimpleResType(url: string): [string, typeof cc.Asset] {
        let resType: typeof cc.Asset;

        if (!this.SIMPLET_RES_FLAG) {
            this.initSimpleResTypeFlag();
        }

        for (let i = 0; i < this.SIMPLET_RES_FLAG.length; i++) {
            if (StringUtils.endsWith(url, this.SIMPLET_RES_FLAG[i])) {
                url = url.substring(0, url.length - this.SIMPLET_RES_FLAG[i].length);
                resType = this.SIMPLET_RES_TYPE[i];
                break;
            }
        }

        //没写的统一默认二进制
        if (undefined === resType) {
            resType = cc.BufferAsset;
            if (url.indexOf(BigImage.bigImageUrlPrev) >= 0
                || url.indexOf('.mtl') >= 0) {
                resType = cc.Asset;
            }
            const idx = url.lastIndexOf('.');
            if (idx > 1) {
                url = url.substring(0, idx);
            }
        }

        return [url, resType];
    }

    /**
     * 载入单个
     * @param url 
     * @param complete 
     * @param type 
     */
    private static loadSimple(
        url: string,
        complete?: (res: typeof cc.Asset | undefined, success: boolean) => void,
        type?: typeof cc.Asset,
        lifeNode?: cc.Node
    ): void {

        //参数合法检查
        if (!url
            || typeof (url) !== 'string'
            || url === 'undefined') {
            if (complete) {
                complete(undefined, false);
            }
            return;
        }

        //补齐路径，推测类型
        if (ApiUtils.ResURL.length > 0 && url.indexOf(ApiUtils.ResURL) === -1) {
            if (!ApiUtils.Released || url.indexOf('.ttf') === -1) {
                url = ApiUtils.ResURL + url;
            }
        }

        if (type) {
            const idx = this.SIMPLET_RES_TYPE.indexOf(type);
            if (idx >= 0
                && url.endsWith(this.SIMPLET_RES_FLAG[idx])) {
                url = url.substring(0, url.length - this.SIMPLET_RES_FLAG[idx].length);
            }
        }
        else {
            const ts = this.getSimpleResType(url);
            url = ts[0];
            type = ts[1];
        }

        //已加载
        const res = cc.resources.get(url, type);
        if (res) {
            // if (complete) {
            //     if (res instanceof cc.BufferAsset) {
            //         complete((res as any)['_buffer'], true);
            //     }
            //     else {
            //         complete(res as any, true);
            //     }
            // }
            // return;
        }

        //启动加载
        this.loadRes(url, type, (err: Error, r: any) => {
            if (!complete) {
                return;
            }
            if (lifeNode && !cc.isValid(lifeNode, true)) {
                return;
            }

            if (err) {
                // console.error(url, err);
                complete(undefined, false);
                return;
            }

            if (r instanceof cc.BufferAsset) {
                complete((r as any)['_buffer'], true);
            }
            else {
                complete(r, true);
            }
        });
    }

    /**获取资源 */
    public static load(
        url: string | string[],
        complete?: (res: (typeof cc.Asset) | cc.SpriteAtlas | cc.Texture2D | undefined, success?: boolean) => void,
        type?: typeof cc.Asset,
        life?: cc.Node,
        progress?: (param: any, success: boolean, idx: number, count: number) => void
    ): void {

        if (!(url instanceof Array)) {
            this.loadSimple(url, complete, type, life);
            return;
        }

        if (url.length === 0) {
            if (complete) {
                complete(undefined, true);
            }
            return;
        }

        let idx = -1;
        const count = url.length;
        const loadEachOne = (res: any, success: boolean) => {
            if (progress && idx >= 0) {
                progress(res, success, idx, count);
            }
            if (life && !cc.isValid(life, true)) {
                return;
            }

            //下载下一个
            idx++;
            if (idx < count) {
                Loader.loadSimple(url[idx], loadEachOne, type, life);
            }
            else {
                if (complete) {
                    complete(undefined, true);
                }
            }
        };
        loadEachOne(undefined, true);
    }

    /**
     * 获取正确的纹理路径
     * @param url 
     * @param isNotTip 
     * @param isSearchBigImg 
     */
    public static getTextureAsset(url: string, isNotTip = false, isSearchBigImg = true): cc.Asset | undefined {
        //完整路径
        if (!url) {
            return;
        }

        //预加载过
        let asset = this.getRes(url);
        if (asset) {
            return asset;
        }

        //写了png、jpg
        if (StringUtils.endsWith(url, '.png') || StringUtils.endsWith(url, '.jpg')) {
            return this.getTextureAsset(url.substring(0, url.length - 4), true);
        }

        //UI图
        if (E_GameClientConfig.UseUIPacker === 1) {
            const v = ApiUtils.ResURL + ApiUtils.PackerUIVersion + 'packer/ui';
            for (let i = 1; i <= E_GameClientConfig.UIPacketSize; i++) {
                let ui = v;
                if (i > 1) {
                    ui += i;
                }
                const sa = this.getRes(ui, cc.SpriteAtlas) as cc.SpriteAtlas;
                if (sa) {
                    asset = sa.getSpriteFrame(url);
                    if (asset) {
                        this.addLoadedRes(url, asset);
                        return asset;
                    }
                }
            }
        }

        //大图资源
        if (isSearchBigImg) {
            const bigImgFullUrl = BigImage.getFullUrl(url);
            asset = this.getRes(bigImgFullUrl);
            if (asset) {
                return asset;
            }
            if (BigImage.isExist(bigImgFullUrl)) {
                return BigImage.preload(bigImgFullUrl);
            }
        }

        //雪碧图资源
        {
            const idx = url.indexOf('/');
            if (idx >= 0) {
                const plist = ApiUtils.ResURL + 'maps/' + url.substr(0, idx);
                const name = url.substr(idx + 1);
                const sa = this.getRes(plist, cc.SpriteAtlas) as cc.SpriteAtlas;
                if (sa) {
                    asset = sa.getSpriteFrame(name);
                    if (asset) {
                        this.addLoadedRes(url, asset);
                        return asset;
                    }
                }
            }
        }

        // 支持单张图
        this.loadRes(url, undefined, (error: Error, resource: any) => {
            if (error && !ApiUtils.Released) {
                console.error(error);
            }
            Loader.addLoadedRes(url, resource);
        });

        if (isNotTip !== true && url.indexOf('/') === -1) {
            console.error('未知的资源路径：', url);
        }
    }

    /**设置本地存储 */
    public static setLocalStorage(key: string, value?: string): void {
        if (this.localStorage.support) {
            key = ApiUtils.GameTitle + key;
            if (value) {
                this.localStorage.setItem(key, value);
            }
            else {
                this.localStorage.removeItem(key);
            }
        }
    }

    /**获取本地存储 */
    public static getLocalStorage(key: string): string | undefined {
        if (this.localStorage.support) {
            key = ApiUtils.GameTitle + key;
            return this.localStorage.getItem(key);
        }
        return undefined;
    }

    /**清空本地存储 */
    public static clearLocalStorage(key?: string): void {
        if (this.localStorage.support) {
            if (key) {
                key = ApiUtils.GameTitle + key;
                this.localStorage.removeItem(key);
            }
            else {
                this.localStorage.clear();
            }
        }
    }

    /**
     * 添加要载入的资源
     * @param resMap 
     * @param resType 
     * @param url 
     */
    public static addLoadListRes(resMap: HashMap<number, string[]>, resType: number, url: string): void {
        if (!resMap) {
            return;
        }
        let list = resMap.get(resType);
        if (!list) {
            list = [];
            resMap.put(resType, list);
        }
        if (list.indexOf(url) === -1) {
            list.push(url);
        }
    }

    /**
     * 载入所有资源
     * @param resMap 
     * @param stopLoadVerify 
     * @param eachOneCallback 
     * @param completeCallback 
     */
    public static loadResList(resMap: HashMap<number, string[]>, stopLoadVerify: Function, eachOneCallback: Function, completeCallback: Function): void {
        const ks = resMap.getKeys();
        let checkAllLoaded: Function;
        let allFlags: HashMap<number, number>;

        if (completeCallback) {
            allFlags = new HashMap<number, number>();
            checkAllLoaded = () => {
                let isAllLoaded = true;
                for (let i = 0; i < ks.length; i++) {
                    if (allFlags.get(ks[i]) !== 1) {
                        isAllLoaded = false;
                        break;
                    }
                }
                if (isAllLoaded) {
                    allFlags.destroy();
                    completeCallback();
                }
            };
        }

        //载入过程
        let load = (resType: E_Memory) => {
            const urls = resMap.get(resType);
            if (!urls || urls.length <= 0) {
                if (allFlags) {
                    allFlags.put(resType, 1);
                }
                return;
            }

            if (allFlags) {
                allFlags.put(resType, 0);
            }

            let loadedIndex = 0;
            const count = urls.length;

            let loadedCallback = (res: typeof cc.Asset | undefined, success: boolean) => {
                if (success && eachOneCallback) {
                    eachOneCallback(resType, loadedIndex);
                }
                loadedIndex++;
                if (loadedIndex >= count) {
                    if (checkAllLoaded) {
                        if (allFlags) {
                            allFlags.put(resType, 1);
                        }
                        checkAllLoaded();
                    }
                }
                else {
                    loadRes();
                }
            };

            let loadRes = () => {
                if (stopLoadVerify && stopLoadVerify()) {
                    return;
                }

                const url = urls[loadedIndex];
                switch (resType) {
                    case E_Memory.Image:
                        if (url.indexOf('plist/') >= 0) {
                            //TODO    MyAnimation.preload(url, myself, loadedCallback);
                        }
                        else {
                            Loader.load(url, loadedCallback);
                        }
                        break;

                    case E_Memory.AniImage:
                        //TODO MyAnimation.preload(url, myself, loadedCallback);
                        break;

                    case E_Memory.Spine:
                        //TODO MySpine.preload(url, myself, loadedCallback);
                        break;

                    default:
                        console.error('unknown memory type res:', resType);
                        break;
                }
            };

            loadRes();
        }

        //开始载入           
        for (let i = 0, len = ks.length; i < len; i++) {
            load(ks[i]);
        }
    }



    /**使用映射表 */
    private static uuidLoadingMap = new HashMap<string, string>();
    /**图标表 */
    private static spriteFrameMap = new HashMap<string, cc.SpriteFrame>();
    /**未找到资源后的通用图标表 */
    private static defaultSpriteFrameMap = new HashMap<string, string>();
    /**精灵默认id */
    private static ccSpriteFrameImageSize = 0;
    /**已提示自由加载不到的情况 */
    private static resUnFoundLoged: any = {};

    /**动态资源回调 */
    private static dynamicSpriteResCallback: (url: string) => string = null;


    /**
     * 设置资源动态回调
     * @param cb 
     */
    public static setDynamicSpriteResCallback(cb: (url: string) => string): void {
        this.dynamicSpriteResCallback = cb;
    }


    /**
     * 动态加载精灵图
     * @param node 
     * @param imgUrl 
     * @param successCB 
     * @param successPreCallback
     * @returns 
     */
    public static loadDynamicSprite(
        node: cc.Node,
        imgUrl: string,
        successCB?: Function,
        successPreCallback?: Function
    ): void {

        //参数不合法
        if (!node
            || !imgUrl
            || !node.isValid
            || imgUrl.trim().length === 0) {
            return;
        }

        //没有组件
        const ccSprite = node.getComponent(cc.Sprite);
        if (!ccSprite) {
            console.error('loadDynamicSprite node not have cc.Sprite component.');
            return;
        }

        //已有资源
        const sp = this.spriteFrameMap.get(imgUrl);
        if (sp) {
            successPreCallback && successPreCallback();
            ccSprite.spriteFrame = sp;
            successCB && successCB();
            return;
        }

        //已在加载
        if (this.uuidLoadingMap.get(node.uuid) === imgUrl) {
            return;
        }
        this.uuidLoadingMap.put(node.uuid, imgUrl);

        //载入资源
        Loader.load(imgUrl, (t2d: cc.Texture2D) => {
            if (t2d) {
                const sp = new cc.SpriteFrame(t2d);
                this.spriteFrameMap.put(imgUrl, sp);

                //增加引用面积
                t2d.addRef();
                sp.addRef();
                this.ccSpriteFrameImageSize += t2d.width * t2d.height;

                // cc.log('dynamic size ' + (this.ccSpriteFrameImageSize / (2048 * 2048)));
                if (this.ccSpriteFrameImageSize >= 2048 * 2048 * 3) {
                    ITimer.callLater(this, this.clearUnUseDynamicSprite);
                }
            }
            else {
                if (!this.resUnFoundLoged[imgUrl]) {
                    console.warn('can not load res: ' + imgUrl);
                    this.resUnFoundLoged[imgUrl] = true;
                }
            }

            //对象载入的资源已变更
            if (this.uuidLoadingMap.get(node.uuid) !== imgUrl) {
                return;
            }
            this.uuidLoadingMap.remove(node.uuid);

            //对象已释放
            if (ApiUtils.isDestroyed(node)) {
                return;
            }

            //加载完毕，进入二次替换
            const sp = this.spriteFrameMap.get(imgUrl);
            if (sp) {
                return this.loadDynamicSprite(node, imgUrl, successCB, successPreCallback);
            }

            //找不到资源的处理
            {
                let t = this.defaultSpriteFrameMap.get(imgUrl);
                if (!t) {
                    if (!this.dynamicSpriteResCallback) {
                        return;
                    }
                    t = this.dynamicSpriteResCallback(imgUrl);
                }
                if (t) {
                    this.defaultSpriteFrameMap.put(imgUrl, t);
                    this.loadDynamicSprite(node, t, successCB, successPreCallback);
                }
            }
        }, cc.Texture2D);
    }


    /**
     * 清空未使用的动态图
     */
    private static clearUnUseDynamicSprite(): void {

        const ks = this.spriteFrameMap.getKeys();
        const vs = this.spriteFrameMap.getValues();
        const spriteList = cc.Canvas.instance.getComponentsInChildren(cc.Sprite);
        const uses: boolean[] = [];

        for (let i = spriteList.length - 1; i >= 0; i--) {
            const sf = spriteList[i].spriteFrame;
            if (!sf || !sf.isValid) {
                continue;
            }
            const idx = vs.indexOf(sf);
            if (-1 === idx) {
                continue;
            }
            uses[idx] = true;
        }

        let newSize = this.ccSpriteFrameImageSize;

        for (let i = vs.length - 1; i >= 0; i--) {
            if (uses[i]) {
                continue;
            }

            const sf = vs[i];
            const t2d = sf.getTexture();

            sf.decRef();
            t2d.decRef();

            newSize -= t2d.width * t2d.height;

            ks.splice(i, 1);
            vs.splice(i, 1);

            // cc.log('clear img ' + t2d.nativeUrl);
        }

        cc.log('dynamic sprite size ' + this.ccSpriteFrameImageSize + ' -> ' + newSize);

        this.ccSpriteFrameImageSize = newSize;
    }
}