import { Handler } from "../../utils/handler/Handler";
const { ccclass } = cc._decorator;

/**
 * 默认事件响应
 */
 @ccclass
export default class ComEventHandler extends cc.Component {
    /**事件管理器 */
    protected handler: Handler = null;


    /**
     * 释放资源
     */
    public onDestroy(): void {
        if (this.handler) {
            this.handler.recover();
            this.handler = null;
        }
        if (super.onDestroy) {
            super.onDestroy();
        }
    }


    /**
     * 事件触发
     */
    public onEventEmit(): void {
        if (this.handler && this.handler.run()) {
            this.handler.recover();
            this.handler = null;
        }
    }


    /**
     * 创建一个
     * @param handler 
     */
    public static create(node: cc.Node, handler: Handler): cc.Component.EventHandler {
        node.addComponent(ComEventHandler).handler = handler;
        const my = new cc.Component.EventHandler();
        my.target = node;
        my.component = 'ComEventHandler';
        my.handler = 'onEventEmit';
        return my;
    }
}