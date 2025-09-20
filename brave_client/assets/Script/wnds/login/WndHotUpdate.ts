import { E_HotUpdateStatus, HotUpdate } from "../../api/io/hot/HotUpdate";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { SuspendTip } from "../com/SuspendTip";
import { WndConfirmDialog } from "../com/WndConfirmDialog";
import { WndLogin } from "./WndLogin";


/**热更界面 */
export class WndHotUpdate extends PrefabUIWnd {

    public init(): void {
        this.loadUIPrefab('ui/com/hotUpdateWnd');
    }

    /**UI初始化 */
    protected initPrefabUI(node: cc.Node) {
        HotUpdate.init((status: E_HotUpdateStatus, tip: string) => {
            switch (status) {
                case E_HotUpdateStatus.Check:
                    SuspendTip.add('正在检测热更新');
                    break;

                case E_HotUpdateStatus.Start:
                    cc.log('开始热更新');
                    break;

                case E_HotUpdateStatus.Doing:
                    if (tip) {
                        SuspendTip.clearAll();
                        SuspendTip.add('正在热更新...' + tip, 5000);
                    }
                    break;

                case E_HotUpdateStatus.Compete:
                    if (tip) {
                        SuspendTip.clearAll();
                        SuspendTip.add(tip);
                    }
                    HotUpdate.onFinish();
                    WndLogin.open();
                    this.close()
                    break;

                case E_HotUpdateStatus.Faild:
                    if (tip){
                        WndConfirmDialog.open('更新失败', tip, () => {
                            cc.game.end();
                        });
                    }
                    break;

                default:
                    WndConfirmDialog.open('更新失败', '错误编码：' + status, () => {
                        cc.game.end();
                    });
                    break;
            }
        });
    }
}