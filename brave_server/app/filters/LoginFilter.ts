import { FrontendOrBackendSession, HandlerCallback, IHandlerFilter, RouteRecord } from "pinus";
import { E_MsgCode } from "../data/defs/proto/E_MsgCode";
import { UnLoginError } from "./UnLoginError";

/**
 * 登陆过滤
 */
export class LoginFilter implements IHandlerFilter {

    /**
     * 前置
     * @param routeRecord 
     * @param msg 
     * @param session 
     * @param next 
     */
    public before(routeRecord: RouteRecord, msg: any, session: FrontendOrBackendSession, next: HandlerCallback): void {
        if (!session.uid || session.uid.length === 0) {
            next(UnLoginError.instance, {
                c: E_MsgCode.UnLogin,
                m: 'please login before game process.'
            });
        }
        next(null);
    }


    /**
     * 后置
     * @param err 
     * @param routeRecord 
     * @param msg 
     * @param session 
     * @param resp 
     * @param next 
     */
    public after(err: Error, routeRecord: RouteRecord, msg: any, session: FrontendOrBackendSession, resp: any, next: HandlerCallback): void {
        next(err, resp);
    }
}
