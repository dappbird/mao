import { Byte } from '../../api/io/Byte';
import { BriSkillEffectBase } from './BriSkillEffectBase';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**战报-添加特效属性枚举*/
export const enum E_BriSkillEffectAdd {
	/**基础信息*/
	BASE = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**战报-添加特效*/
export class BriSkillEffectAdd {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_BRI_SKILL_EFFECT_ADD_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_BRI_SKILL_EFFECT_ADD_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: BriSkillEffectAdd[] = [];

	/**创建入口*/
	public static create(json?: string): BriSkillEffectAdd {
		const c = this.POOL.pop() || new BriSkillEffectAdd();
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
		if (BriSkillEffectAdd.POOL.indexOf(this) === -1) {
			BriSkillEffectAdd.POOL.push(this);
		}
	}

	/**基础信息*/
	public get base() {
		return this._base;
	}



	/**通过枚举获取值*/
	public getV(k: E_BriSkillEffectAdd): any {
		switch (k) {
			case E_BriSkillEffectAdd.BASE: return this._base;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_BriSkillEffectAdd, v: any): void {
		switch (k) {
			case E_BriSkillEffectAdd.BASE: this._base = v; break;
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
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._base) {
			json.base = this._base.stringify(false);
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
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		this._base.toBytes(byte);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._base.fromBytes(byte);
		return this;
	}


	/**克隆*/
	public clone(): BriSkillEffectAdd {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = BriSkillEffectAdd.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = BriSkillEffectAdd.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//基础信息
			if (idx === E_BriSkillEffectAdd.BASE) {
				const fui: string = us[i + 1];
				if (this._base) {
					this._base.processUpdate(fui);
				}
				else {
					console.error('BriSkillEffectAdd base is null when update.');
				}
				IAsync.dispatch(eventID, idx);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in BriSkillEffectAdd with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: BriSkillEffectAdd): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		//基础信息
		{
			const ui = this._base.getCompareInfo(other._base);
			if (ui && ui.length > 0) {
				updates.push(E_BriSkillEffectAdd.BASE, ui);
			}
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(BriSkillEffectAdd.TOTAL_EVENT_ID, this.getV(0));
	}

}
