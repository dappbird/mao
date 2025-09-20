import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PrefabUIWnd } from "./PrefabUIWnd";


/**
 * 窗体类型
 */
export const enum E_ConfirmWndType {
    /**确认取消框 */
    ConfiremCancel,
    /**单中间按钮 */
    Notify,
}


/**通用-提示框*/
export class WndConfirmDialog extends PrefabUIWnd {


    //初始化
    public init(title: string, content: string, cb: Function, mode = E_ConfirmWndType.ConfiremCancel): void {
        this.loadUIPrefab('ui/com/confirm', (node: cc.Node) => {
            const tl = NodeUtils.getChildByName(node, 'title').getComponent(cc.Label);
            tl.string = title;

            const rt = NodeUtils.getChildByName(node, 'content').getComponent(cc.RichText);
            rt.maxWidth = node.width - 50;
            rt.string = content;

            const btn_confirm = NodeUtils.getChildByName(node, 'btn_confirm');
            const btn_cancel = NodeUtils.getChildByName(node, 'btn_cancel');
            const btn_ok = NodeUtils.getChildByName(node, 'btn_ok');

            switch (mode) {
                case E_ConfirmWndType.ConfiremCancel:
                    {
                        btn_ok.active = false;
                        btn_confirm.active = true;
                        btn_cancel.active = true;

                        Button.addDefaultListener(btn_confirm, () => {
                            this.close();
                            cb && cb(1);
                        });
                        Button.addDefaultListener(btn_cancel, () => {
                            this.close();
                            cb && cb(0);
                        });
                    }
                    break;

                case E_ConfirmWndType.Notify:
                    {
                        btn_ok.active = true;
                        btn_confirm.active = false;
                        btn_cancel.active = false;

                        Button.addDefaultListener(btn_ok, () => {
                            this.close();
                            cb && cb(0);
                        });
                    }
                    break;
            }
        });
    }
}