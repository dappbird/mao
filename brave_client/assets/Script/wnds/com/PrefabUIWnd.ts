import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { Wnd } from "../../api/nodes/wnd/Wnd";
import { WndMgr } from "../../api/nodes/wnd/WndMgr";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { SuspendTip } from "./SuspendTip";


/**
 * 预制体窗体
 */
export abstract class PrefabUIWnd extends Wnd {

    /**打开成功后要关闭的窗体 */
    private _openSuccessCloseCb: Wnd = null;
    /**预制体节点 */
    protected prefabUINode: cc.Node = null;

    /**打开成功后要关闭的窗体 */
    public set openSuccessCloseCb(closeWnd: Wnd) {
        this._openSuccessCloseCb = closeWnd;
    }

    /**
     * 载入预制体
     * @param url 
     */
    protected loadUIPrefab(url: string, cb?: Function): void {
        url = 'prefabs/' + url;

        const fullScreen = this.fullScreen;
        const autoMask = this.wndAutoMask;
        this.fullScreen = false;
        this.wndAutoMask = false;

        Loader.loadRes(url, cc.Prefab, (_, assets: cc.Prefab) => {
            if (assets) {
                const node = this.prefabUINode = NodeUtils.instantiate(assets);
                this.addChildAtOrder(node, 1);
                this.initPrefabUI(node);
                this.fullScreen = fullScreen;
                this.wndAutoMask = autoMask;
                WndMgr.update(false);
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.PrefabUIOpenComplete), this, true);
                if (this._openSuccessCloseCb) {
                    this._openSuccessCloseCb.close();
                }
                cb && cb(node);
            }
            else {
                this.close();
                this.loadPrefabFaild();
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.PrefabUIOpenComplete), this, false);
                SuspendTip.add('载入窗体资源失败！');
                console.error('can not load ui prefab:' + url);
            }
        });
    }

    /**预制体ui初始化 */
    protected initPrefabUI(node: cc.Node): void {
    }

    /**预制体载入失败 */
    protected loadPrefabFaild(): void {
    }
}