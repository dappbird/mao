import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";



/**加载背景 */
export class WndLoginBg extends PrefabUIWnd {
    /**热更版本 */
    private HotupdateVersion: string = '1.2.7';
    protected constructor() {
        super();
        this.fullScreen = true;
    }

    public init(): void {
        this.loadUIPrefab('login/login_bg');
    }

    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.getChildByName(node, 'version').getComponent(cc.Label).string = 'v' + this.HotupdateVersion;
    }
}