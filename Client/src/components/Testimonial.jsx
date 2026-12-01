import { Star } from "lucide-react";
import { dummyTestimonialData } from "../assets/assets";

const Testimonial = () => {
  return (
    <section
      id="feedback"
      className="border-y border-[#E5E2DC] bg-[#F3F1ED] py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="max-w-xl">
          <p className="font-mono-label text-xs uppercase tracking-wider text-[#B45309]">
            Early Feedback
          </p>
          <h2 className="font-serif-display mt-2 text-3xl text-[#18181B] sm:text-4xl">
            Built for practical daily workflows.
          </h2>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {dummyTestimonialData.map((testimonial) => (
            <div
              key={testimonial.name}
              className="flex flex-col justify-between rounded-lg border border-[#DCD8CF] bg-white p-6"
            >
              <div>
                <div className="flex items-center gap-1">
                  {Array(5)
                    .fill(0)
                    .map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${
                          idx < testimonial.rating
                            ? "fill-[#B45309] text-[#B45309]"
                            : "text-[#DCD8CF]"
                        }`}
                      />
                    ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#3D3B37]">
                  &ldquo;{testimonial.content}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-[#EFECE6] pt-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#18181B] text-xs font-semibold text-white">
                  {testimonial.initials}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-[#18181B]">
                    {testimonial.name}
                  </h3>
                  <p className="text-xs text-[#5C5A54]">{testimonial.title}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonial;
