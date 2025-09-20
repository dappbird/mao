import { SuspendTip } from "../../../wnds/com/SuspendTip";
import { ApiUtils } from "../../utils/ApiUtils";
import { StringUtils } from "../../utils/StringUtils";
import { HotUpdateComponent } from "./HotUpdateComponent";


/**
 * 热更状态
 */
export const enum E_HotUpdateStatus {
    /**检测 */
    Check,
    /**开始 */
    Start,
    /**进行中 */
    Doing,
    /**结束 */
    Compete,
    /**出错 */
    Faild,
}


/**热更新 */
export class HotUpdate {
    /**文件进度 */
    public static fileProgress = 0;
    /**已更文件数 */
    public static downloadedFiles = 0;
    /**总文件数 */
    public static totalFiles = 0;

    /**字节进度 */
    public static byteProgress = 0;
    /**已更字节数 */
    public static downloadedBytes = 0;
    /**总字节数 */
    public static totalBytes = 0;

    /**热更新路径 */
    private static _storagePath: string = null;
    /**热更接口 jsb.AssetsManager*/
    private static _am: any = null;
    /**更新中 */
    private static _updating = false;
    /**可重试 */
    private static _canRetry = false;
    /**失败次数 */
    private static _failCount = 0;
    /**热更回调 */
    private static _gameHotUpdateCallback: Function = null;
    /**am初始化完毕 */
    private static amInited = false;


    /**
     * 初始化热更新
     * @returns 
     */
    public static init(callback: Function): void {
        this._gameHotUpdateCallback = callback;
        if (!cc.sys.isNative) {
            this.callback(E_HotUpdateStatus.Compete);
            return;
        }

        this.fileProgress = 0;
        this.byteProgress = 0;
        this._storagePath = this.getWritablePath() + 'remote-asset';
        this.tryUpdate(true);
    }


    /**
     * 获取路径
     * @returns 
     */
    private static getWritablePath(): string {
        return (jsb.fileUtils ? jsb.fileUtils.getWritablePath() : '/');
    }


    /**结束 */
    public static onFinish(): void {
        if (this._am) {
            this._am.setEventCallback(null);
            this._am.setVerifyCallback(null);
            this._am = null;
        }
    }


    /**
     * 回调
     * @param v 
     * @param tip 
     */
    private static callback(v: E_HotUpdateStatus, tip?: string): void {
        if (this._gameHotUpdateCallback) {
            this._gameHotUpdateCallback(v, tip);
        }
    }


    /**
     * 版本号对比
     * @param versionA 
     * @param versionB 
     */
    private static versionCompareHandle(versionA: string, versionB: string): number {
        const vA = versionA.split('.');
        const vB = versionB.split('.');
        for (let i = 0; i < vA.length; ++i) {
            const a = parseInt(vA[i]);
            const b = parseInt(vB[i] || '0');
            if (a === b) {
                continue;
            }
            else {
                return a - b;
            }
        }
        if (vB.length > vA.length) {
            return -1;
        }
        else {
            return 0;
        }
    }


    /**
     * 验证回调
     * @param path 
     * @param asset 
     * @returns 
     */
    private static verifyCallback(path: string, asset: any): boolean {
        // When asset is compressed, we don't need to check its md5, because zip file have been deleted.
        const compressed = asset.compressed;
        // Retrieve the correct md5 value.
        const expectedMD5 = asset.md5;
        // asset.path is relative path and path is absolute.
        const relativePath = asset.path;
        // The size of asset file, but this value could be absent.
        const size = asset.size;
        if (compressed) {
            cc.log("Verification passed : " + relativePath);
            return true;
        }
        else {
            cc.log("Verification passed : " + relativePath + ' (' + expectedMD5 + ')');
            return true;
        }
    }


    /**
     * 初始化本地文件索引
     */
    private static initAssetManangerState(): void {

        if (this.amInited
            && this._am.getState() !== (jsb as any).AssetsManager.State.UNINITED) {
            return;
        }

        this.amInited = true;

        let initSuccess = false;
        const mainCanvas = cc.director.getScene().getChildByName('Canvas');

        do {
            if (!mainCanvas) {
                SuspendTip.add('hot update can not find canvas.', 3000);
                break;
            }

            const mainComp = mainCanvas.getComponent(HotUpdateComponent);
            if (!mainComp) {
                SuspendTip.add('hot update can not find component.', 3000);
                break;
            }

            //尝试二级目录
            const urls = mainComp.hotUpdateUrl.nativeUrl;
            if (urls) {
                this._am.loadLocalManifest(urls);
                if (this._am.getLocalManifest() && this._am.getLocalManifest().isLoaded()) {
                    initSuccess = true;
                    break;
                }
            }
            else {
                SuspendTip.add('hot update native url not exist.', 3000);
            }

            //尝试一级目录
            const url = mainComp.hotUpdateUrl;
            if (url) {
                this._am.loadLocalManifest(url);
                if (this._am.getLocalManifest() && this._am.getLocalManifest().isLoaded()) {
                    initSuccess = true;
                    break;
                }
            }
            else {
                SuspendTip.add('hot update config url not exist.', 3000);
            }

            if (!cc.loader.md5Pipe
                || (cc.sys.os !== cc.sys.OS_ANDROID && cc.sys.os !== cc.sys.OS_IOS)) {
                break;
            }

            //尝试md5

            //native url
            try {
                const u2 = cc.loader.md5Pipe.transformURL(urls);
                this._am.loadLocalManifest(u2);
                if (this._am.getLocalManifest() && this._am.getLocalManifest().isLoaded()) {
                    initSuccess = true;
                    break;
                }
            }
            catch {
            }

            //url
            try {
                const u2 = cc.loader.md5Pipe.transformURL(url);
                this._am.loadLocalManifest(u2);
                if (this._am.getLocalManifest() && this._am.getLocalManifest().isLoaded()) {
                    initSuccess = true;
                    break;
                }
            }
            catch {
            }
        } while (false);

        // 如果全部不成功
        if (initSuccess) {
            cc.log('hot update init success.');
        }
        else {
            cc.error('can not load local manifest');
        }
    }


    /**
     * 检测更新
     * @returns 
     */
    private static checkUpdate(): void {
        if (!this._am) {
            return;
        }
        if (this._updating) {
            cc.log('Checking or updating ...');
            return;
        }

        this.initAssetManangerState();

        if (!this._am.getLocalManifest() || !this._am.getLocalManifest().isLoaded()) {
            this.callback(E_HotUpdateStatus.Faild, '加载本地manifest文件失败');
            return;
        }

        this.callback(E_HotUpdateStatus.Check);
        this._am.setEventCallback(this.checkUpdateCallback.bind(this));
        this._updating = true;
        this._am.checkUpdate();
    }


    /**
     * 更新检测回调
     * @param event 
     * @returns 
     */
    private static checkUpdateCallback(event: any) {

        let needUpdate = false;
        let error = true;
        let tip: string = null;

        switch (event.getEventCode()) {
            case (jsb as any).EventAssetsManager.ERROR_NO_LOCAL_MANIFEST:
                tip = '读取不到本地配置文件';
                break;

            case (jsb as any).EventAssetsManager.ERROR_DOWNLOAD_MANIFEST:
                tip = '远程配置文件下载错误';
                break;

            case (jsb as any).EventAssetsManager.ERROR_PARSE_MANIFEST:
                tip = '解析配置文件错误';
                break;

            case (jsb as any).EventAssetsManager.ALREADY_UP_TO_DATE:
                {
                    tip = '当前已经是最新版本';
                    error = false;
                }
                break;

            case (jsb as any).EventAssetsManager.NEW_VERSION_FOUND:
                {
                    tip = '发现新版本，正尝试更新';
                    this.fileProgress = 0;
                    this.byteProgress = 0;
                    needUpdate = true;
                    error = false;
                }
                break;

            default:
                cc.log('Code: ' + event.getEventCode());
                return;
        }

        this._am.setEventCallback(null);
        this._updating = false;     //为了符合启动 this.hotUpdate()

        //回调
        if (needUpdate) {
            this.callback(E_HotUpdateStatus.Start, tip);
            this.hotUpdate();
        }
        else {
            this.callback(error ? E_HotUpdateStatus.Faild : E_HotUpdateStatus.Compete, tip);
        }
    }


    /**热更新 */
    private static hotUpdate(): void {
        if (this._am && !this._updating) {
            this._am.setEventCallback(this.hotUpdateCallback.bind(this));
            this.initAssetManangerState();
            this._failCount = 0;
            this._updating = true;
            this._am.update();
        }
    }


    /**热更回调 */
    private static hotUpdateCallback(event: any): void {

        let stopUpdate = false;
        let complete = false;
        let needRestart = false;
        let tip: string = null;

        switch (event.getEventCode()) {
            case (jsb as any).EventAssetsManager.ERROR_NO_LOCAL_MANIFEST:
                {
                    tip = '本地没有配置文件';
                    stopUpdate = true;
                }
                break;

            case (jsb as any).EventAssetsManager.ERROR_DOWNLOAD_MANIFEST:
            case (jsb as any).EventAssetsManager.ERROR_PARSE_MANIFEST:
                {
                    tip = '下载manifest文件失败';
                    stopUpdate = true;
                }
                break;

            case (jsb as any).EventAssetsManager.UPDATE_PROGRESSION:
                {
                    this.byteProgress = event.getPercent();
                    this.downloadedBytes = event.getDownloadedBytes();
                    this.totalBytes = event.getTotalBytes();

                    this.fileProgress = event.getPercentByFile();
                    this.downloadedFiles = event.getDownloadedFiles();
                    this.totalFiles = event.getTotalFiles();

                    const msg = event.getMessage();
                    if (msg) {
                        cc.log('Updated file: ' + msg);
                    }

                    const cur = StringUtils.getBigNumberShow(this.downloadedBytes);
                    const max = StringUtils.getBigNumberShow(this.totalBytes);
                    if (max !== '0'){
                        tip = cur + '/' + max;
                    }
                }
                break;

            case (jsb as any).EventAssetsManager.ALREADY_UP_TO_DATE:
                {
                    tip = '已经是最新版本了';
                    complete = true;
                    stopUpdate = true;
                }
                break;

            case (jsb as any).EventAssetsManager.UPDATE_FINISHED:
                {
                    tip = '更新完成，' + event.getMessage();
                    needRestart = true;
                }
                break;

            case (jsb as any).EventAssetsManager.UPDATE_FAILED:
                {
                    tip = '更新失败，' + event.getMessage();
                    this._canRetry = true;
                }
                break;

            case (jsb as any).EventAssetsManager.ERROR_UPDATING:
                {
                    tip = '资源更新出错:  ' + event.getAssetId() + ', ' + event.getMessage();
                }
                break;

            case (jsb as any).EventAssetsManager.ERROR_DECOMPRESS:
                {
                    tip = '解压失败，' + event.getMessage();
                }
                break;

            default:
                break;
        }

        if (stopUpdate) {
            this._am.setEventCallback(null);
            this._updating = false;
        }

        if (needRestart) {
            this._am.setEventCallback(null);
            // Prepend the manifest's search path
            const searchPaths = jsb.fileUtils.getSearchPaths() || [];

            //添加最初、最新
            for (let n = 0; n < 2; n++) {
                const list = n === 0 ? jsb.fileUtils.getOriginalSearchPaths() : this._am.getLocalManifest()?.getSearchPaths();
                if (!list) {
                    continue;
                }
                for (let i = list.length - 1; i >= 0; i--) {
                    if (searchPaths.indexOf(list[i]) === -1) {
                        searchPaths.splice(0, 0, list[i]);
                    }
                }
            }

            const sps = JSON.stringify(searchPaths);
            cc.log('neweast search path: ' + sps);

            // This value will be retrieved and appended to the default search path during game startup,
            // please refer to samples/js-tests/main.js for detailed usage.
            // !!! Re-add the search paths in main.js is very important, otherwise, new scripts won't take effect.
            cc.sys.localStorage.setItem('HotUpdateSearchPaths', sps);
            jsb.fileUtils.setSearchPaths(searchPaths);

            //需要跟jsb那边修改的路径一致，目前好像不用，放着防止报错
            cc.sys.localStorage.setItem(ApiUtils.GameTitle + 'HotUpdateSearchPaths', sps);

            //重启
            cc.audioEngine.stopAll();
            setTimeout(() => {
                cc.game.restart();
            }, 500);

            //
            return;
        }

        //回调
        if (this._updating) {
            if (this._canRetry) {
                this._failCount++;
                if (this._failCount >= 6) {      //重试很多次了，都失败
                    this.callback(E_HotUpdateStatus.Faild, tip);
                    this._canRetry = false;
                }
                else {
                    this.tryUpdate(false);
                }
            }
            else {
                this.callback(E_HotUpdateStatus.Doing, tip);
            }
        }
        else {
            if (complete) {
                this.callback(E_HotUpdateStatus.Compete, tip);
            }
            else {
                this.callback(E_HotUpdateStatus.Faild, tip);
            }
        }
    }


    /**
     * 重试更新
     */
    private static tryUpdate(isInit = false): void {
        if (this._updating) {
            if (this._canRetry) {
                this._canRetry = false;
                cc.log('Retry failed Assets...' + this._failCount);
                this._am.downloadFailedAssets();
            }
            return;
        }

        if (!isInit) {
            cc.log('Retry init AssetsManager');
        }

        if (this._am) {
            this._am.setEventCallback(null);
            this._am.setVerifyCallback(null);
            this._am = null;
        }

        this.amInited = false;
        this._am = new (jsb as any).AssetsManager('', this._storagePath, this.versionCompareHandle);
        this._am.setVerifyCallback(this.verifyCallback.bind(this));
        if (cc.sys.os === cc.sys.OS_ANDROID) {
            this._am.setMaxConcurrentTask(1);
        }
        this.checkUpdate();
    }
}