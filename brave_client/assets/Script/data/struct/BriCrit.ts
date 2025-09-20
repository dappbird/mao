import { Byte } from '../../api/io/Byte';
import { BriSkillEffectBase } from './BriSkillEffectBase';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**战报-暴击属性枚举*/
export const enum E_BriCrit {
	/**基础信息*/
	BASE = 0,
	/**暴击率 * 10000*/
	CRIT = 1,
	/**枚举数量*/
	EnumCount = 2
}


/**战报-暴击*/
export class BriCrit {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BRI_CRIT_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BRI_CRIT_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: BriCrit[] = [];

	/**创建入口*/
	public static create(json?: string): BriCrit {
		const c = this.POOL.pop() || new BriCrit();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**基础信息*/
	protected _base: BriSkillEffectBase = null;
	/**暴击率 * 10000 (int32)*/
	protected _crit: number;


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
		if (BriCrit.POOL.indexOf(this) === -1) {
			BriCrit.POOL.push(this);
		}
	}

	/**基础信息*/
	public get base() {
		return this._base;
	}


	/**暴击率 * 10000*/
	public get crit() {
		return this._crit;
	}


	/**暴击率 * 10000*/
	public set crit(v: number) {
		this._crit = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_BriCrit): any {
		switch (k) {
			case E_BriCrit.BASE: return this._base;
			case E_BriCrit.CRIT: return this._crit;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BriCrit, v: any): void {
		switch (k) {
			case E_BriCrit.BASE: this._base = v; break;
			case E_BriCrit.CRIT: this._crit = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//基础信息
		if (this._base) {
			this._base.destroy();
			this._base = null;
		}
		if (!fromDestroy) {
			this._base = BriSkillEffectBase.create();
		}
		//暴击率 * 10000
		this._crit = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._base) {
			json.base = this._base.stringify(false);
		}
		if (this._crit) {
			json.crit = this._crit;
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
		if (json.base) {
			this._base.destroy();
			this._base = BriSkillEffectBase.create(json.base);
		}
		if (json.crit) {
			this._crit = json.crit;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		this._base.toBytes(byte);
		byte.writeInt32(this._crit);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._base.fromBytes(byte);
		this._crit = byte.readInt32();
		return this;
	}


	/**克隆*/
	public clone(): BriCrit {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BriCrit.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BriCrit.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//基础信息
			if (idx === E_BriCrit.BASE) {
				const fui: string = us[i + 1];
				if (this._base) {
					this._base.processUpdate(fui);
				}
				else {
					console.error('BriCrit base is null when update.');
				}
				IAsync.dispatch(eventID, idx);
				i += 2;
				continue;
			}
			//暴击率 * 10000
			if (idx === E_BriCrit.CRIT) {
				const oldv = this._crit;
				this._crit = us[i + 1];
				IAsync.dispatch(eventID, idx, this._crit, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in BriCrit with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BriCrit): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		//基础信息
		{
			const ui = this._base.getCompareInfo(other._base);
			if (ui && ui.length > 0) {
				updates.push(E_BriCrit.BASE, ui);
			}
		}
		if (this._crit !== other._crit) {
			updates.push(E_BriCrit.CRIT, this._crit);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(BriCrit.TOTAL_EVENT_ID, this.getV(0));
	}

}
