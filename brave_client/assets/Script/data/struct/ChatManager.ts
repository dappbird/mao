import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';
import { MathUtils } from '../../api/math/MathUtils';



/**聊天管理器属性枚举*/
export const enum E_ChatManager {
	/**最后发送时间*/
	LAST_SEND_TIME = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**聊天管理器*/
export class ChatManager {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_CHAT_MANAGER_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_CHAT_MANAGER_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: ChatManager[] = [];

	/**创建入口*/
	public static create(json?: string): ChatManager {
		const c = this.POOL.pop() || new ChatManager();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**最后发送时间 (uint8, long)*/
	protected _lastSendTime: HashMap<number, number> = null;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (ChatManager.POOL.indexOf(this) === -1) {
			ChatManager.POOL.push(this);
		}
	}

	/**设置最后发送时间*/
	public putLastSendTime(k: number, v: number): number {
		const ov = this._lastSendTime.put(k, v);
		return ov || 0;
	}


	/**获取最后发送时间*/
	public getLastSendTime(k: number) {
		return this._lastSendTime.get(k) || 0;
	}


	/**删除最后发送时间*/
	public removeLastSendTime(k: number): number {
		const ov = this._lastSendTime.remove(k);
		return ov || 0;
	}


	/**获取最后发送时间映射表-键值(外部改变将导致出错，只能用于遍历)*/
	public getLastSendTimeKeys(): number[] {
		return this._lastSendTime.getKeys();
	}


	/**获取最后发送时间映射表-值(外部改变将导致出错，只能用于遍历)*/
	public getLastSendTimeValues(): number[] {
		return this._lastSendTime.getValues();
	}


	/**清空最后发送时间映射表*/
	public clearLastSendTimeMap(): void {
		this._lastSendTime.clear();
	}



	/**通过枚举获取值*/
	public getV(k: E_ChatManager): any {
		switch (k) {
			case E_ChatManager.LAST_SEND_TIME: return this._lastSendTime;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_ChatManager, v: any): void {
		switch (k) {
			case E_ChatManager.LAST_SEND_TIME: this._lastSendTime = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//最后发送时间
		if (this._lastSendTime) {
			this._lastSendTime.clear();
		}
		else {
			this._lastSendTime = new HashMap<number, number>();
		}
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._lastSendTime.size() > 0) {
			const ks = this._lastSendTime.getKeys();
			const vs = this._lastSendTime.getValues();
			json.lastSendTime = [ks, vs];
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.lastSendTime) {
			const ks: number[] = json.lastSendTime[0];
			const vs: number[] = json.lastSendTime[1];
			if (ks && vs && ks.length === vs.length) {	//json
				this._lastSendTime.setKeyAndValueList(ks, vs);
			}
			else if (json.lastSendTime.getKeys && json.lastSendTime.getValues) {	//结构体
				const ks2 = json.lastSendTime.getKeys();
				const vs2 = json.lastSendTime.getValues();
				if (ks2 && vs2 && ks2.length === vs2.length) {
					for (let i = 0, len = vs2.length; i < len; i++) {
						this._lastSendTime.put(ks2[i], vs2[i]);	//重新添加，防止数据公用后被释放导致bug
					}
				}
			}
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		//最后发送时间
		{
			const ks = this._lastSendTime.getKeys();
			const vs = this._lastSendTime.getValues();
			const len = ks.length;
			byte.writeUint16(len);
			for (let i = 0; i < len; i++) {
				byte.writeUint8(ks[i]);
				byte.writeLongNumber(vs[i]);
			}
		}
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		//最后发送时间
		{
			const len = byte.readUint16();
			for (let i = 0; i < len; i++) {
				const k = byte.readUint8();
				const v = byte.readLongNumber();
				this._lastSendTime.put(k, v);
			}
		}
		return this;
	}


	/**克隆*/
	public clone(): ChatManager {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = ChatManager.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = ChatManager.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];

			//最后发送时间
			if (idx === E_ChatManager.LAST_SEND_TIME) {
				const k: number = us[i + 1];
				const newv :number = us[i + 2];
				const oldv = this.putLastSendTime(k, newv);
				IAsync.dispatch(eventID, idx, k, newv, oldv);
				i += 3;
				continue;
			}

			console.error('[Struct Data] can not find enum in ChatManager with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: ChatManager): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];


		//最后发送时间
		{
			const idx = E_ChatManager.LAST_SEND_TIME;
			const ks1 = this._lastSendTime.getKeys();
			const ks2 = other._lastSendTime.getKeys();
			const vs1 = this._lastSendTime.getValues();
			const vs2 = other._lastSendTime.getValues();
			const rs = MathUtils.intersectSortedArray(ks1, ks2, vs1, vs2);
			if (rs[0].length > 0) {
				const list = rs[0];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLastSendTime(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[1].length > 0) {
				const list = rs[1];
				for (let i = 0, len = list.length; i < len; i++) {
					const k = list[i];
					const newv = this.getLastSendTime(k);
					updates.push(idx, k, newv);
				}
			}
			if (rs[2].length > 0) {
				const list = rs[2];
				for (let i = 0, len = list.length; i < len; i++) {
					updates.push(idx, list[i], 0);
				}
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(ChatManager.TOTAL_EVENT_ID, this.getV(0));
	}

}
