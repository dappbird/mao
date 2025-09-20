const { ccclass, property } = cc._decorator;

/**热更入口 */
@ccclass
export class HotUpdateComponent extends cc.Component {
    @property({ type: cc.Asset })
    hotUpdateUrl: cc.Asset = null;
}