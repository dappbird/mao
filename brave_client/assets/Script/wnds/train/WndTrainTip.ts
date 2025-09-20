import { PrefabUIWnd } from "../com/PrefabUIWnd";


/**
 * 训练结果弹窗
 */
export class WndTrainTip extends PrefabUIWnd {
    /**选中事件 */
    private static readonly SEL_EVENT = 'WndTrain_Sel_Pos_Event';
    /**当前选中的部位 */
    protected posSelected = -1;


    /**
     * 初始化窗体
     * @param lv 
     * @param tlv 
     */
    public init(lv: number, tlv: number): void {
        this.loadUIPrefab('train/train_main');
        this.initUI(this.prefabUINode, lv, tlv);
    }


    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {

    }

    /**
     * ui初始化
     * @param node 
     */
    protected initUI(node: cc.Node, lv: number, tlv: number): void {








        
    }

}